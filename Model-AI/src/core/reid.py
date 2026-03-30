# src/core/reid.py
import cv2
import torch
import numpy as np
import torchreid

class ReID:
    def __init__(self, device='cpu'):
        self.device = device
        # osnet_x1_0 rất nhẹ và chạy realtime tốt
        self.model = torchreid.models.build_model(
            name='osnet_x1_0',
            num_classes=1000,
            pretrained=True
        )
        self.model.eval()
        self.device = 'cuda' if torch.cuda.is_available() else 'cpu'
        self.model.to(self.device)

        # Chuẩn bị bộ transform chuẩn của torchreid
        self.transform = torchreid.data.transforms.build_transforms(
            height=256, width=128,
            is_train=False
        )[1]

    def get_embedding(self, image):
        if image is None or image.size == 0:
            return None
            
        img = cv2.resize(image, (128, 256))
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        tensor = self.transform(img).unsqueeze(0).to(self.device)

        with torch.no_grad():
            feat = self.model(tensor)

    
        return feat.cpu().numpy().flatten()
    def get_embedding(self, image):
        if image is None or image.size == 0:
            return None
            
        img = cv2.resize(image, (128, 256))
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        tensor = self.transform(img).unsqueeze(0).to(self.device)

        with torch.no_grad():
            feat = self.model(tensor)

        feat = feat.cpu().numpy().flatten()
        # 🎯 FIX CHUẨN: Normalize L2 để dùng cho Cosine Similarity
        feat = feat / (np.linalg.norm(feat) + 1e-10)
        return feat