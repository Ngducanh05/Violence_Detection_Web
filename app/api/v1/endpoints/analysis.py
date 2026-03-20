from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
import uuid

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.analysis import AnalysisSessionCreate, AnalysisSessionRead, AnalysisSessionDetail, AnalysisEventRead
from app.models.video import Video
from app.models.analysis import AnalysisSession, AnalysisEvent # Giả định bạn đã map model này
from app.schemas.analysis import AnalysisSessionCreate, AnalysisSessionRead, AnalysisSessionDetail

router = APIRouter()

@router.post("/start", response_model=AnalysisSessionRead, status_code=status.HTTP_201_CREATED)
def start_analysis(
    payload: AnalysisSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    D1. Start Analysis: Yêu cầu AI phân tích một video.
    """
    # 1. Kiểm tra video tồn tại và thuộc về user
    video = db.query(Video).filter(
        Video.id == payload.video_id,
        Video.owner_user_id == current_user.id,
        Video.deleted_at.is_(None)
    ).first()
    
    if not video:
        raise HTTPException(status_code=404, detail="Không tìm thấy video hợp lệ để phân tích.")

    # 2. Tạo Session trong DB
    new_session = AnalysisSession(
        owner_user_id=current_user.id,
        video_id=video.id,
        pipeline_spec=payload.pipeline_spec,
        analysis_hash=uuid.uuid4().hex, # Sinh mã hash tạm thời
        status="pending"
    )
    
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    
    # TODO: TÍCH HỢP MESSAGE QUEUE TẠI ĐÂY
    # Ví dụ: celery_app.send_task('run_violence_detection', args=[new_session.id, video.raw_path])
    
    return new_session

@router.get("", response_model=List[AnalysisSessionRead])
def get_my_analysis_sessions(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    D2. View My Analysis Sessions: Lấy danh sách các phiên chạy AI của mình.
    """
    sessions = db.query(AnalysisSession).filter(
        AnalysisSession.owner_user_id == current_user.id,
        AnalysisSession.deleted_at.is_(None)
    ).order_by(AnalysisSession.created_at.desc()).offset(skip).limit(limit).all()
    
    return sessions

@router.get("/{session_id}", response_model=AnalysisSessionDetail)
def get_analysis_detail(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    D3 & D4. View Analysis Detail & Event Timeline: Xem chi tiết phiên chạy và danh sách cảnh bạo lực.
    """
    session = db.query(AnalysisSession).filter(
        AnalysisSession.id == session_id,
        AnalysisSession.owner_user_id == current_user.id,
        AnalysisSession.deleted_at.is_(None)
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên phân tích.")
        
    # Lấy danh sách events thuộc về session này (D4)
    events = db.query(AnalysisEvent).filter(AnalysisEvent.session_id == session.id).all()
    
    # Gắn events vào object session để trả về
    session_response = AnalysisSessionDetail.model_validate(session)
    session_response.events = [AnalysisEventRead.model_validate(e) for e in events]
    
    return session_response

@router.delete("/sessions/{session_id}", status_code=204)
def delete_analysis_session(session_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session = db.query(AnalysisSession).filter(AnalysisSession.id == session_id, AnalysisSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên phân tích")
    
    db.delete(session) # Xóa cứng vì phiên phân tích thường không cần giữ nếu user muốn xóa
    db.commit()
    return None