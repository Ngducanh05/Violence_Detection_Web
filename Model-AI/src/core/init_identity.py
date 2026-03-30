# src/core/init_identity.py
import os
import glob
import numpy as np
import torch  # 🔥 Thư viện tối quan trọng để gọi GPU

from src.core.faceid import FaceID
from src.core.reid import ReID

def init_identity_system():
    print("⏳ Đang khởi tạo Identity System...")
    
    # 🔥 TỰ ĐỘNG BẮT MẠCH XEM MÁY CÓ GPU (CUDA) KHÔNG
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f"⚡ Chuẩn bị đẩy FaceID & ReID lên thiết bị: {device.upper()}")
    
    # Truyền lệnh ép xung (device) vào thẳng ruột Model
    face_model = FaceID(device=device)
    reid_model = ReID(device=device)

    # Quét thư mục db/ để nạp vector
    face_db = {
        os.path.basename(f).replace('_face.npy', ''): np.load(f)
        for f in glob.glob("db/*_face.npy")
    }

    body_db = {
        os.path.basename(f).replace('_body.npy', ''): np.load(f)
        for f in glob.glob("db/*_body.npy")
    }
    
    print(f"✅ Đã nạp Face DB ({len(face_db)} người) và Body DB ({len(body_db)} người)")

    # ⚠️ TRẢ VỀ MODEL VÀ DB, KHÔNG TRẢ VỀ MANAGER
    return {
        "face_model": face_model,
        "reid_model": reid_model,
        "face_db": face_db,
        "body_db": body_db
    }