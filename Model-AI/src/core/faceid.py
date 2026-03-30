# src/core/faceid.py
import numpy as np
from insightface.app import FaceAnalysis

# src/core/faceid.py

class FaceID:
    def __init__(self, device='cpu'):
        self.device = device
        self.app = FaceAnalysis(name='buffalo_l', root='./', providers=['CPUExecutionProvider'] if device == 'cpu' else ['CUDAExecutionProvider'])

    def get_embedding(self, image):
        return None, None