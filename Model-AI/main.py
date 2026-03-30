import os
import tempfile
import joblib
import uvicorn
import logging
import uuid
import numpy as np
import httpx
import shutil
import torch

from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, HTTPException, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from ultralytics import YOLO
from src.utils.config_loader import load_config
from src.pipeline.violence_pipeline import run_violence_pipeline
from src.core.init_identity import init_identity_system

# =========================================================
# ⚙️ CONFIG + LOGGER
# =========================================================
logging.basicConfig(level=logging.INFO, format="%(asctime)s - [%(levelname)s] - %(message)s")
logger = logging.getLogger(__name__)

BASE_URL = os.getenv("BASE_URL", "http://localhost:8001")
WEB_BACKEND_URL = os.getenv("WEB_BACKEND_URL", "http://localhost:8000/api/v1")
INTERNAL_SECRET_KEY = "toi_nho_ngoc_nhu_vai_ca_lon"

# 🔥 QUẢ BOM ĐÃ ĐƯỢC GỠ: Tạo sẵn Set để lưu các session đang chạy
processing_sessions = set()

def convert_numpy_to_python(obj):
    if isinstance(obj, dict): return {k: convert_numpy_to_python(v) for k, v in obj.items()}
    elif isinstance(obj, list): return [convert_numpy_to_python(item) for item in obj]
    elif isinstance(obj, (np.integer, np.int64)): return int(obj)
    elif isinstance(obj, (np.floating, np.float32, np.float64)): return float(obj)
    elif isinstance(obj, np.ndarray): return convert_numpy_to_python(obj.tolist())
    return obj

# =========================================================
# ⚙️ 1. LIFESPAN (LOAD MODEL)
# =========================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 [STARTUP] AI Model Server starting...")
    try:
        cfg = load_config()
        app.state.cfg = cfg
        
        # 🔥 ĐÁNH THỨC SỨC MẠNH GPU
        device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"⚡ Đang chạy mô hình trên thiết bị: {device.upper()}")

        # Load và ép YOLO lên GPU
        yolo_model = YOLO(cfg["paths"]["yolo"])
        yolo_model.to(device)

        app.state.loaded_models = {
            'yolo': yolo_model,
            'xgb_data': joblib.load(cfg["paths"]["model"])
        }
        
        data = app.state.loaded_models['xgb_data']
        app.state.loaded_models.update({
            'xgb_booster': data.get('booster', data.get('model')),
            'xgb_features': data['features'],
            'xgb_scaler': data.get('scaler')
        })
        
        # Lưu luôn cái device vào state để lát truyền qua pipeline nếu cần
        app.state.device = device 
        
        app.state.identity_bundle = init_identity_system()
        logger.info("✅ Models loaded successfully!")
    except Exception as e:
        logger.error(f"❌ [INIT ERROR] {e}", exc_info=True)
        app.state.loaded_models = None
    yield
    app.state.loaded_models = None


# =========================================================
# 🚀 KHỞI TẠO APP VÀ MỞ CỬA KHO VIDEO
# =========================================================
app = FastAPI(title="AI Violence Service", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"],
)

# Đã đặt đúng chỗ: Sau khi app ra đời mới bắt đầu mount
os.makedirs("outputs/videos", exist_ok=True)
app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")


# =========================================================
# 🔥 2. LOGIC CHẠY NGẦM (BACKGROUND TASK)
# =========================================================
async def process_video_background(
    video_path: str, output_path: str, output_filename: str, 
    session_id: str, job_id: str, pipeline_cfg: dict, 
    loaded_models: dict, identity_bundle: dict
):
    try:
        logger.info(f"🎬 [BACKGROUND] Bắt đầu phân tích Session: {session_id}")
        
        # ⚠️ CHẠY AI PIPELINE Ở ĐÂY (TRONG THREADPOOL)
        events, max_prob = await run_in_threadpool(
            run_violence_pipeline,
            cfg=pipeline_cfg,
            logger=logger,
            loaded_models=loaded_models,
            identity_bundle=identity_bundle,
            request_id=job_id,
            device=app.state.device
        )

        final_video_url = f"{BASE_URL}/outputs/videos/{output_filename}"

        # 🔥 BẮN CALLBACK VỀ WEB BACKEND (ĐÃ ÉP KIỂU CHUẨN XÁC)
        sync_payload = {
            "session_id": str(session_id),  
            "status": "completed",
            "max_prob": float(max_prob),    
            "processed_video_path": str(final_video_url),
            "events": convert_numpy_to_python(events),  
            "analysis_hash": str(job_id)
        }

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{WEB_BACKEND_URL}/analysis/internal/sync-analysis",
                json=sync_payload,
                headers={"X-Internal-Secret": INTERNAL_SECRET_KEY},
                timeout=30.0
            )
            res.raise_for_status()
            logger.info(f"✅ Sync session {session_id} về Backend thành công.")

    except Exception as e:
        logger.error(f"❌ Pipeline Background Error: {e}", exc_info=True)
        # Báo lỗi về Backend 8000
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    f"{WEB_BACKEND_URL}/analysis/internal/sync-analysis",
                    json={"session_id": str(session_id), "status": "failed", "analysis_hash": str(job_id)},
                    headers={"X-Internal-Secret": INTERNAL_SECRET_KEY},
                    timeout=10.0
                )
        except: pass
    finally:
        # 🔥 QUAN TRỌNG NHẤT: XÓA LOCK KHI CHẠY XONG HOẶC LỖI
        processing_sessions.discard(session_id)
        logger.info(f"🔓 Đã mở khóa Session: {session_id}")

        # Dọn dẹp video tạm
        if video_path and os.path.exists(video_path):
            try: os.remove(video_path)
            except: pass


# =========================================================
# ⚡ 3. API ENDPOINT (TRẢ VỀ NGAY LẬP TỨC < 1s)
# =========================================================
@app.post("/api/analyze")
async def analyze_video(
    background_tasks: BackgroundTasks, 
    file: UploadFile = File(...),
    session_id: str = Form(...) 
):
    if not app.state.loaded_models:
        raise HTTPException(status_code=500, detail="AI Models chưa được load.")

    # 🔥 CHẶN ĐỨNG REQUEST TRÙNG LẶP (SESSION LOCK)
    if session_id in processing_sessions:
        logger.warning(f"⚠️ Từ chối chạy trùng. Session {session_id} đang được xử lý!")
        return {
            "status": "already_processing",
            "message": "Video này đang được AI xử lý, vui lòng đợi.",
            "session_id": session_id
        }

    # KHÓA SESSION LẠI
    processing_sessions.add(session_id)

    job_id = str(uuid.uuid4())[:8]
    video_path = None

    try:
        # 1. Lưu file tạm (Nhanh)
        suffix = os.path.splitext(file.filename)[1] or ".mp4"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            video_path = tmp.name
            content = await file.read()
            tmp.write(content)

        output_filename = f"result_{session_id}_{job_id}.mp4"
        output_path = os.path.join("outputs", "videos", output_filename)
        
        pipeline_cfg = app.state.cfg.copy()
        pipeline_cfg["paths"]["video_in"] = video_path
        pipeline_cfg["paths"]["video_out"] = output_path
        
        # 2. GIAO VIỆC CHO THẰNG ĐỆ CHẠY NGẦM 
        background_tasks.add_task(
            process_video_background,
            video_path, output_path, output_filename,
            session_id, job_id, pipeline_cfg, 
            app.state.loaded_models, app.state.identity_bundle
        )

        # 3. TRẢ VỀ NGAY LẬP TỨC
        return {
            "status": "queued", 
            "message": "Đã nhận video, AI đang xử lý ngầm",
            "session_id": session_id,
            "job_id": job_id
        }

    except Exception as e:
        # Nếu có lỗi ngay khúc lưu file, phải mở khóa ngay
        processing_sessions.discard(session_id)
        if video_path and os.path.exists(video_path):
            os.remove(video_path)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)