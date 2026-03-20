from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from datetime import datetime

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.video import Video
from app.schemas.video import VideoRead
from app.services import video_service

router = APIRouter()

@router.post("/upload", response_model=VideoRead, status_code=status.HTTP_201_CREATED)
async def upload_video(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    C1. Upload Video: Tải video lên hệ thống, tính hash và lưu file vật lý.
    """
    if not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File không đúng định dạng video.")
        
    # Gọi logic từ service (đã viết ở các bước trước)
    video = await video_service.save_upload_video(db, file, current_user.id) 
    return video

@router.get("", response_model=List[VideoRead])
def get_my_videos(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    C2. View My Videos: Lấy danh sách video của User đang đăng nhập (chưa bị xóa mềm).
    """
    videos = db.query(Video).filter(
        Video.owner_user_id == current_user.id,
        Video.deleted_at.is_(None) # Chỉ lấy video chưa xóa
    ).order_by(Video.created_at.desc()).offset(skip).limit(limit).all()
    
    return videos

@router.get("/{video_id}", response_model=VideoRead)
def get_video_detail(
    video_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    C3. View Video Detail: Xem chi tiết một video cụ thể.
    """
    video = db.query(Video).filter(
        Video.id == video_id,
        Video.owner_user_id == current_user.id,
        Video.deleted_at.is_(None)
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Không tìm thấy video hoặc bạn không có quyền truy cập.")
        
    return video

@router.delete("/{video_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_video(
    video_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    C4. Soft-delete Video: Xóa mềm video (cập nhật deleted_at thay vì xóa khỏi DB).
    """
    video = db.query(Video).filter(
        Video.id == video_id,
        Video.owner_user_id == current_user.id,
        Video.deleted_at.is_(None)
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Không tìm thấy video.")
        
    # Xóa mềm
    video.deleted_at = datetime.utcnow()
    db.commit()
    
    return