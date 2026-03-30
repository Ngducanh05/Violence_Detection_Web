from asyncio.log import logger
import torch
import cv2
import numpy as np
import joblib
import xgboost as xgb
from collections import defaultdict
from tqdm import tqdm
import os
import json
import time
import subprocess
import os

from src.utils.geometry import bbox_center, compute_iou
from src.utils.visualizer import draw_cyber_box
from src.core.tracker import merge_tracks
from src.core.features import compute_features_advanced, get_torso_scale
from src.core.decision import classify_interaction_state
from src.core.faceid import FaceID
from src.core.reid import ReID
from src.core.identity_manager import IdentityManager

# Khóa luồng GPU
from threading import Lock
MODEL_LOCK = Lock()

# =========================================================
# 🚀 PHASE 1: SCAN
# =========================================================
# =========================================================
# 🚀 PHASE 1: SCAN
# =========================================================
def scan_phase(yolo, cap, total_frames, CONF_THRESHOLD, IMG_SIZE):
    raw_tracks = defaultdict(lambda: {"frame": [], "bbox": [], "kp": []})

    for frame_idx in tqdm(range(total_frames), desc="[1/4] Scanning"):
        ret, frame = cap.read()
        if not ret: break

        current_device = 0 if torch.cuda.is_available() else 'cpu'

        res = yolo.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            conf=CONF_THRESHOLD,
            imgsz=IMG_SIZE,
            verbose=False,
            classes=[0],
            device=current_device # <-- Động và thông minh
        )
        
        if res and res[0].boxes.id is not None and res[0].keypoints is not None:
            kps_xy = res[0].keypoints.xy.cpu().numpy()

            if hasattr(res[0].keypoints, 'conf') and res[0].keypoints.conf is not None:
                kps_conf = res[0].keypoints.conf.cpu().numpy()
            else:
                kps_conf = np.ones((kps_xy.shape[0], kps_xy.shape[1]))

            for b, i, k_xy, k_cf in zip(
                res[0].boxes.xyxy.cpu().numpy(),
                res[0].boxes.id.cpu().numpy().astype(int),
                kps_xy,
                kps_conf
            ):
                raw_tracks[i]["frame"].append(frame_idx)
                raw_tracks[i]["bbox"].append(b)

                kp_full = np.concatenate([k_xy, k_cf[:, None]], axis=1)
                raw_tracks[i]["kp"].append(kp_full)

    return raw_tracks


# =========================================================
# 🧹 PHASE 2: CLEAN
# =========================================================
def clean_phase(raw_tracks, TRACKLET_LEN, MAX_FRAME_GAP, MAX_PIXEL_DIST, SIMILARITY_THRESH):
    clean_dict = merge_tracks(raw_tracks, MAX_FRAME_GAP, MAX_PIXEL_DIST, SIMILARITY_THRESH)

    final_tracks = {}

    for tid, t in clean_dict.items():
        if len(t["frame"]) < TRACKLET_LEN:
            continue

        idx = np.argsort(t["frame"])
        sorted_kps = np.array(t["kp"])[idx]
        smoothed_kps = sorted_kps
        avg_scale = get_torso_scale(smoothed_kps)

        final_tracks[tid] = {
            "frames": np.array(t["frame"])[idx],
            "bbox": np.array(t["bbox"])[idx],
            "kp": smoothed_kps,
            "scale_cache": avg_scale
        }

    return final_tracks


# =========================================================
# 🧠 PHASE 3: INFERENCE
# =========================================================
def inference_phase(
    final_tracks,
    booster,
    feature_order,
    scaler,
    STRIDE,
    TRACKLET_LEN,
    INTERACTION_FAR,
    PEAK_VEL_THRESH,
    COLORS
):
    frame_map = defaultdict(list)

    for tid, t in final_tracks.items():
        sc = t["scale_cache"]
        for i, f in enumerate(t["frames"]):
            frame_map[f].append({
                "tid": tid,
                "center": bbox_center(t["bbox"][i]),
                "scale": sc
            })

    result_map = defaultdict(dict)
    safety_lock = defaultdict(int)
    hugging_count = defaultdict(int)
    ema_prob = defaultdict(float)

    for tid, t in tqdm(final_tracks.items(), desc="[3/4] Inference"):
        frames = t["frames"]
        kps = t["kp"]
        bboxes = t["bbox"]
        sc = t["scale_cache"]

        for i in range(0, len(frames) - TRACKLET_LEN + 1, STRIDE):
            chunk_kps = kps[i:i+TRACKLET_LEN]
            chunk_bbox = bboxes[i:i+TRACKLET_LEN]

            sf = frames[i]
            peers = frame_map[sf]
            min_dist = INTERACTION_FAR
            curr_c = bbox_center(chunk_bbox[0])

            if len(peers) > 1:
                for p in peers:
                    if p["tid"] == tid:
                        continue

                    mask = final_tracks[p["tid"]]["frames"] == sf
                    if np.any(mask):
                        other_bbox = final_tracks[p["tid"]]["bbox"][mask][0]
                    else:
                        continue

                    iou = compute_iou(chunk_bbox[0], other_bbox)

                    if iou > 0.3:
                        min_dist = 0.5
                        break
                    else:
                        d = np.linalg.norm(curr_c - p["center"]) / sc
                        min_dist = min(min_dist, d)

            feat_dict, w_vel, w_jerk = compute_features_advanced(
                chunk_kps,
                chunk_bbox,
                min_dist,
                sc,
                PEAK_VEL_THRESH
            )

            vec = np.array([feat_dict[f] for f in feature_order]).reshape(1, -1)

            if scaler:
                vec = scaler.transform(vec)

            raw_prob_curr = float(
                booster.predict(xgb.DMatrix(vec, feature_names=feature_order))[0]
            )

            raw_prob = 0.6 * ema_prob[tid] + 0.4 * raw_prob_curr
            ema_prob[tid] = raw_prob

            adj, label, color = classify_interaction_state(
                feat_dict, w_vel, w_jerk, raw_prob, COLORS
            )

            if label == "HUGGING":
                hugging_count[tid] += 1
            else:
                hugging_count[tid] = 0

            if hugging_count[tid] >= 8:
                safety_lock[tid] = 30

            if safety_lock[tid] > 0:
                final_prob = min(raw_prob, 0.35)
                safety_lock[tid] -= 1
            else:
                final_prob = np.clip(raw_prob + adj, 0.0, 1.0)

            for j in range(TRACKLET_LEN):
                curr_f = frames[i+j]

                if tid not in result_map[curr_f] or final_prob > result_map[curr_f][tid].get("prob", 0):
                    result_map[curr_f][tid] = {
                        "prob": final_prob,
                        "raw_prob": raw_prob,
                        "label": label,
                        "color": color
                    }

    return result_map


# =========================================================
# 🎥 PHASE 4: RENDER + IDENTITY FUSION + EVENT EXTRACTION
# =========================================================
def render_phase(
    cap, 
    result_map, 
    final_tracks, 
    OUTPUT_PATH, 
    EVIDENCE_DIR,
    fps, 
    total_frames, 
    VIOLENCE_THRESHOLD, 
    GAP_ALLOW,
    face_model=None, 
    reid_model=None, 
    identity_manager=None
):
    out = cv2.VideoWriter(
        OUTPUT_PATH,
        cv2.VideoWriter_fourcc(*'avc1'),
        fps,
        (int(cap.get(3)), int(cap.get(4)))
    )

    frame_idx = 0
    events = []
    max_prob_global = 0.0

    event_buffers = defaultdict(list)
    last_violent_frames = defaultdict(lambda: -9999)

    for _ in tqdm(range(total_frames), desc="[4/4] Rendering & FaceID"):
        ret, frame = cap.read()
        if not ret:
            break

        h_img, w_img = frame.shape[:2]
        violent_detected = False

        # Cleanup memory đúng timeline (Dọn track rác mỗi 60 frames)
        if identity_manager and frame_idx % 60 == 0:
            identity_manager.cleanup_old_tracks(frame_idx)

        if frame_idx in result_map:
            for tid, info in result_map[frame_idx].items():
                t_data = final_tracks[tid]
                frames_arr = np.array(t_data["frames"])
                mask = frames_arr == frame_idx

                if not np.any(mask):
                    continue

                bbox = t_data["bbox"][mask][0]

                # =================================================
                # 🕵️ IDENTITY LOGIC (Bản Nâng Cấp Gọn Nhẹ)
                # =================================================
                name = "Unknown"
                
                if identity_manager:
                    # 1. Đánh dấu track_id này VẪN CÒN SỐNG ở frame này (Chống xóa nhầm)
                    identity_manager.last_seen[tid] = frame_idx

                    # 2. Xử lý Bbox an toàn
                    x1, y1, x2, y2 = map(int, bbox)
                    x1, y1 = max(0, x1), max(0, y1)
                    x2, y2 = min(w_img, x2), min(h_img, y2)

                    # 3. Lấy tên (Nếu đã khóa tên thì lấy luôn)
                    if tid in identity_manager.id_to_name:
                        name = identity_manager.id_to_name[tid]
                        
                    # 4. Nếu chưa khóa tên và Bbox/Crop hợp lệ -> Cố gắng nhận diện
                    elif x2 > x1 and y2 > y1:
                        crop = frame[y1:y2, x1:x2]
                        
                        if crop.size > 0 and crop.shape[0] >= 50 and crop.shape[1] >= 30:
                            if frame_idx % 5 == 0:
                                face_emb, body_emb = None, None
                                # 🛡️ Bọc TRY...EXCEPT vào đây để chống sập
                                try:
                                    if face_model:
                                        face_emb, _ = face_model.get_embedding(crop)
                                    if face_emb is None and reid_model:
                                        body_emb = reid_model.get_embedding(crop)
                                except Exception as e:
                                    # Nếu FaceID dở chứng, in ra log nhỏ và bỏ qua
                                    logger.warning(f"[Identity Error] Frame {frame_idx} - Track {tid}: {e}")
                                    
                                name = identity_manager.update(tid, frame_idx, face_emb, body_emb)

                # =================================================
                # 🎯 DRAW & EVENT EXTRACTION (Theo từng TID)
                # =================================================
                label = info["label"]
                prob = info["prob"]
                raw_prob = info["raw_prob"]
                color = info["color"]

                is_violent = label in ["STRIKING", "GRAPPLING"] and prob > VIOLENCE_THRESHOLD
                if is_violent:
                    violent_detected = True

                max_prob_global = max(max_prob_global, raw_prob)

                text = f"{name} | {label}"
                draw_cyber_box(frame, bbox, color, text, prob, is_violent)

                # 🛠️ GOM NHÓM SỰ KIỆN CHO TỪNG VÕ SĨ
                if is_violent:
                    event_buffers[tid].append((frame_idx, label, raw_prob, name))
                    last_violent_frames[tid] = frame_idx

                    if prob > 0.85:
                        x1, y1, x2, y2 = map(int, bbox)
                        crop_ev = frame[max(0, y1):min(h_img, y2), max(0, x1):min(w_img, x2)]
                        if crop_ev.size > 0 and crop_ev.shape[0] >= 50 and crop_ev.shape[1] >= 30:
                            safe_name = name.replace(" ", "_") 
                            cv2.imwrite(os.path.join(EVIDENCE_DIR, f"f{frame_idx}_t{tid}_{safe_name}.jpg"), crop_ev)
                else:
                    if len(event_buffers[tid]) > 0 and (frame_idx - last_violent_frames[tid] > GAP_ALLOW):
                        if len(event_buffers[tid]) > 5:
                            start, end = event_buffers[tid][0][0], event_buffers[tid][-1][0]
                            peak_event = max(event_buffers[tid], key=lambda x: x[2])
                            
                            if peak_event[2] > 0.70 and (end - start) > 10:
                                typ = max(set(x[1] for x in event_buffers[tid]), key=lambda x: sum(1 for y in event_buffers[tid] if y[1]==x))
                                events.append({
                                    "start_frame": start,
                                    "end_frame": end,
                                    "peak_frame": peak_event[0],
                                    "duration_sec": round((end - start + 1) / fps, 2),
                                    "type": typ,
                                    "peak_prob": float(peak_event[2]),
                                    "max_prob": float(peak_event[2]),
                                    "main_suspect": peak_event[3],
                                    "track_id": tid
                                })
                        event_buffers[tid].clear()
                        last_violent_frames[tid] = -9999

        if violent_detected:
            cv2.putText(frame, "VIOLENCE DETECTED!", (50, 60), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 0, 255), 3)

        out.write(frame)
        frame_idx += 1

    for tid, buffer in event_buffers.items():
        if len(buffer) > 5:
            peak_event = max(buffer, key=lambda x: x[2])
            if peak_event[2] > 0.70:
                events.append({
                    "start_frame": buffer[0][0],
                    "end_frame": buffer[-1][0],
                    "peak_frame": peak_event[0],
                    "duration_sec": round((buffer[-1][0] - buffer[0][0] + 1) / fps, 2),
                    "type": max(set(x[1] for x in buffer), key=lambda x: sum(1 for y in buffer if y[1]==x)),
                    "peak_prob": float(peak_event[2]),
                    "max_prob": float(peak_event[2]),
                    "main_suspect": peak_event[3],
                    "track_id": tid
                })
    
    event_buffers.clear()
    last_violent_frames.clear()

    out.release()
    return events, max_prob_global

# =========================================================
# ⚙️ MAIN ORCHESTRATOR 
# =========================================================
def run_violence_pipeline(cfg, logger, loaded_models=None, identity_bundle=None, request_id=None, device="cpu"):
    """
    API Ready: Hàm điều phối tổng hợp.
    """
    prefix = f"[REQ-{request_id}] " if request_id else ""
    if logger: logger.info(f"{prefix}=== KHỞI ĐỘNG PIPELINE ===")

    # 1. Bóc tách Model và DB dùng chung
    face_model, reid_model, identity_manager = None, None, None
    if identity_bundle:
        face_model = identity_bundle["face_model"]
        reid_model = identity_bundle["reid_model"]
        
        # 🎯 TẠO MANAGER MỚI CHO TỪNG REQUEST (Bảo vệ luồng)
        identity_manager = IdentityManager(
            face_db=identity_bundle["face_db"],
            body_db=identity_bundle["body_db"]
        )

    video_in = cfg['paths']['video_in']
    video_out = cfg['paths']['video_out']
    evidence_dir = cfg['paths'].get('evidence_dir', 'output/evidence')
    active_colors = {k: tuple(v) for k, v in cfg['visual']['colors'].items()}
    
    os.makedirs(evidence_dir, exist_ok=True)

    # Lấy mô hình Load sẵn
    yolo = loaded_models['yolo']
    booster = loaded_models['xgb_booster']
    feature_order = loaded_models['xgb_features']
    scaler = loaded_models.get('xgb_scaler')

    # Load Video
    cap = cv2.VideoCapture(video_in)
    if not cap.isOpened(): raise ValueError("Không mở được video input")
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    # Phase 1
    with MODEL_LOCK:
        raw_tracks = scan_phase(yolo, cap, total_frames, cfg['yolo']['conf_threshold'], cfg['yolo']['img_size'])
    
    # Phase 2
    final_tracks = clean_phase(raw_tracks, cfg['tracking']['tracklet_len'], cfg['tracking']['max_frame_gap'], cfg['tracking']['max_pixel_dist'], cfg['tracking']['similarity_thresh'])
    
    # Phase 3
    result_map = inference_phase(final_tracks, booster, feature_order, scaler, cfg['tracking']['stride'], cfg['tracking']['tracklet_len'], cfg['interaction']['interaction_far'], cfg['feature']['peak_vel_thresh'], active_colors)

    # Phase 4 (Tua cap về 0 để đọc lại)
    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
    events, max_prob = render_phase(
        cap, result_map, final_tracks, video_out, evidence_dir, fps, total_frames,
       cfg['model']['violence_threshold'], cfg['tracking']['max_frame_gap'],
        face_model, reid_model, identity_manager
    )

    cap.release()

    if logger: logger.info(f"{prefix}=== HOÀN TẤT ===")
    
    return events, max_prob