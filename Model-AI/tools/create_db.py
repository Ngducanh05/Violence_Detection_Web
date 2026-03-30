# tools/create_db.py
import os
import cv2
import numpy as np
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.core.faceid import FaceID
from src.core.reid import ReID

def create_embeddings(raw_dir="data/raw_images", out_dir="db"):
    os.makedirs(out_dir, exist_ok=True)
    
    print("⏳ Đang load Models...")
    face_model = FaceID()
    reid_model = ReID()
    
    # Lặp qua từng thư mục con (mỗi thư mục là 1 người)
    for person_name in os.listdir(raw_dir):
        person_dir = os.path.join(raw_dir, person_name)
        if not os.path.isdir(person_dir): continue
        
        print(f"Processing: {person_name}...")
        face_embs, body_embs = [], []
        
        for filename in os.listdir(person_dir):
            if not filename.lower().endswith(('.png', '.jpg', '.jpeg')): continue
                
            img_path = os.path.join(person_dir, filename)
            img = cv2.imread(img_path)
            if img is None: continue
            
            # Trích xuất Face
            f_emb, _ = face_model.get_embedding(img)
            if f_emb is not None: face_embs.append(f_emb)
                
            # Trích xuất Body
            b_emb = reid_model.get_embedding(img)
            if b_emb is not None: body_embs.append(b_emb)
        
        # 🎯 FIX CHUẨN: Lấy trung bình cộng (Mean) và Normalize lại
        if face_embs:
            avg_face = np.mean(face_embs, axis=0)
            avg_face = avg_face / (np.linalg.norm(avg_face) + 1e-10) # Chống chia 0
            np.save(os.path.join(out_dir, f"{person_name}_face.npy"), avg_face)
            print(f"  ✅ Lưu Face DB ({len(face_embs)} ảnh)")
            
        if body_embs:
            avg_body = np.mean(body_embs, axis=0)
            avg_body = avg_body / (np.linalg.norm(avg_body) + 1e-10)
            np.save(os.path.join(out_dir, f"{person_name}_body.npy"), avg_body)
            print(f"  ✅ Lưu Body DB ({len(body_embs)} ảnh)")

if __name__ == "__main__":
    create_embeddings()