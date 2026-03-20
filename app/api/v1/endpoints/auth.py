from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta
from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, create_access_token
from app.schemas.user import UserCreate, UserResponse, UserLogin, Token
from app.models.user import User

# Giả định bạn đã tạo model UserCredential trong app/models/user.py hoặc file riêng
# Nếu chưa, hãy import class tương ứng map với bảng user_credentials
from app.models.user import UserCredential 

router = APIRouter()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    """ A1. Đăng ký tài khoản User mới """
    # Kiểm tra email tồn tại
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="Email đã được đăng ký trong hệ thống.",
        )
    
    # 1. Tạo User
    new_user = User(
        email=user_in.email,
        username=user_in.username,
        phone=user_in.phone,
        role="user",
        status="active"
    )
    db.add(new_user)
    db.flush() # Lấy new_user.id mà chưa commit

    # 2. Tạo Password (lưu vào bảng user_credentials)
    new_credential = UserCredential(
        user_id=new_user.id,
        password_hash=get_password_hash(user_in.password),
        password_algo="bcrypt"
    )
    db.add(new_credential)
    db.commit()
    db.refresh(new_user)
    
    return new_user

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    """ A2. Đăng nhập và nhận JWT Token """
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Email hoặc mật khẩu không đúng.")
    
    if user.status != "active":
        raise HTTPException(status_code=400, detail="Tài khoản đã bị khóa.")

    credential = db.query(UserCredential).filter(UserCredential.user_id == user.id).first()
    if not credential or not verify_password(login_data.password, credential.password_hash):
        # TODO: Cập nhật failed_login_count vào bảng user_security ở đây
        raise HTTPException(status_code=400, detail="Email hoặc mật khẩu không đúng.")

    # TODO: Cập nhật last_login_at vào bảng users ở đây

    access_token = create_access_token(subject=user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }