# src/core/identity_manager.py
import numpy as np
from collections import defaultdict, deque

def cosine_similarity(a, b):
    if a is None or b is None: return 0.0
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-10)

class IdentityManager:
    def __init__(self, face_db, body_db, lock_threshold=3, face_thresh=0.45, body_thresh=0.6):
        self.face_db = face_db
        self.body_db = body_db

        self.id_to_name = {}       
        # 🎯 FIX 1: Giới hạn buffer tối đa 10 phần tử (Sliding Window)
        self.vote_buffer = defaultdict(lambda: deque(maxlen=10))
        self.last_seen = {}        

        self.lock_threshold = lock_threshold
        self.face_thresh = face_thresh
        self.body_thresh = body_thresh

    def match(self, emb, db, threshold):
        best_name, best_score = "Unknown", -1.0 
        for name, ref_emb in db.items():
            sim = cosine_similarity(emb, ref_emb)
            if sim > best_score:
                best_score, best_name = sim, name

        if best_score >= threshold: return best_name, best_score
        return "Unknown", best_score

    def update(self, track_id, current_frame, face_emb=None, body_emb=None):
        self.last_seen[track_id] = current_frame

        if track_id in self.id_to_name:
            return self.id_to_name[track_id]

        name = "Unknown"

        # 🎯 FIX 2: Phân luồng ưu tiên Face rõ ràng
        if face_emb is not None:
            name, score = self.match(face_emb, self.face_db, threshold=self.face_thresh)

        # Fallback xuống Body nếu Face tạch hoặc không có Face
        if name == "Unknown" and body_emb is not None:
            name, score = self.match(body_emb, self.body_db, threshold=self.body_thresh)

        # Voting
        if name != "Unknown":
            self.vote_buffer[track_id].append(name)
            
            if len(self.vote_buffer[track_id]) >= self.lock_threshold:
                # Đếm số lượng trong deque
                buffer_list = list(self.vote_buffer[track_id])
                final_name = max(set(buffer_list), key=buffer_list.count)
                self.id_to_name[track_id] = final_name
                return final_name

        return "Unknown"

    def cleanup_old_tracks(self, current_frame, max_age=60):
        dead_tracks = [tid for tid, last_f in self.last_seen.items() if (current_frame - last_f) > max_age]
        for tid in dead_tracks:
            if tid in self.id_to_name: del self.id_to_name[tid]
            if tid in self.vote_buffer: del self.vote_buffer[tid]
            if tid in self.last_seen: del self.last_seen[tid]