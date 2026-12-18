from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import UserCreate, UserLogin, PushTokenUpdate, UserResponse
from app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(
    prefix="/users",
    tags=["Users"]
)

@router.post("/register")
def register(user: UserCreate, db: Session = Depends(get_db)):

    clean_email = user.email.strip().lower()
    
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == clean_email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    new_user = User(
        name=user.name,
        email=clean_email,
        phone=user.phone.strip() if user.phone else user.phone,
        password=hash_password(user.password.strip())
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "User Registered Successfully",
        "id": new_user.id
    }

@router.post("/admin/mechanic")
def add_mechanic(user: UserCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    clean_email = user.email.strip().lower()
    existing_user = db.query(User).filter(User.email == clean_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Mechanic ID already exists")

    new_user = User(
        name=user.name,
        email=clean_email,
        phone=user.phone.strip(),
        password=hash_password(user.password.strip()),
        role="mechanic"
    )
    db.add(new_user)
    db.commit()
    return {"message": "Mechanic added"}

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

from app.schemas import UserUpdate
@router.put("/me", response_model=UserResponse)
def update_current_user_profile(
    user_update: UserUpdate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    if user_update.name is not None:
        current_user.name = user_update.name
    if user_update.email is not None:
        # Check if email is already taken
        if user_update.email != current_user.email:
            existing_user = db.query(User).filter(User.email == user_update.email).first()
            if existing_user:
                raise HTTPException(status_code=400, detail="Email already taken")
        current_user.email = user_update.email
    if user_update.phone is not None:
        current_user.phone = user_update.phone
        
    db.commit()
    db.refresh(current_user)
    return current_user

@router.put("/push-token")
def update_push_token(token_data: PushTokenUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    current_user.expo_push_token = token_data.token
    db.commit()
    return {"message": "Push token updated successfully"}

from app.schemas import UserPasswordChange
@router.put("/password")
def change_password(password_data: UserPasswordChange, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not verify_password(password_data.current_password, str(current_user.password)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password"
        )
    
    current_user.password = hash_password(password_data.new_password)
    db.commit()
    return {"message": "Password changed successfully"}

import random
from pydantic import BaseModel

otp_store = {}

class ForgotPasswordRequest(BaseModel):
    email: str

@router.post("/forgot-password")
def forgot_password(request: ForgotPasswordRequest, db: Session = Depends(get_db)):
    clean_identifier = request.email.strip().lower()
    user = db.query(User).filter(
        (User.email == clean_identifier) | (User.phone == request.email.strip())
    ).first()
    
    if not user:
        # Prevent enumeration
        return {"message": "If an account exists, an OTP has been sent."}
        
    otp = str(random.randint(1000, 9999))
    otp_store[user.email] = otp
    print(f"=====================================\nDEMO MODE: OTP for {user.email} (Phone: {user.phone}) is {otp}\n=====================================")
    
    return {"message": "OTP sent successfully", "demo_otp": otp}

class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str

@router.post("/reset-password")
def reset_password(request: ResetPasswordRequest, db: Session = Depends(get_db)):
    clean_identifier = request.email.strip().lower()
    
    user = db.query(User).filter(
        (User.email == clean_identifier) | (User.phone == request.email.strip())
    ).first()
    
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
        
    if user.email not in otp_store or otp_store[user.email] != request.otp:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
        
    user.password = hash_password(request.new_password.strip())
    db.commit()
    
    # Clear the OTP
    del otp_store[user.email]
    
    return {"message": "Password reset successfully!"}


@router.post("/login")
def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    # Standardize email input to avoid mobile keyboard auto-capitalization or trailing spaces
    clean_email = user_credentials.email.strip().lower()
    
    user = db.query(User).filter(
        (User.email == clean_email) | (User.phone == user_credentials.email.strip())
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Invalid Credentials"
        )
        
    if not verify_password(user_credentials.password.strip(), str(user.password)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Invalid Credentials"
        )
        
    access_token = create_access_token(data={"user_id": user.id})
    
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "user_id": user.id,
        "role": user.role
    }

from fastapi.security import OAuth2PasswordRequestForm

@router.post("/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(
        (User.email == form_data.username) | (User.phone == form_data.username)
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Invalid Credentials"
        )
        
    if not verify_password(form_data.password, str(user.password)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Invalid Credentials"
        )
        
    access_token = create_access_token(data={"user_id": user.id})
    
    return {
        "access_token": access_token, 
        "token_type": "bearer"
    }

from typing import List
@router.get("/", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(User).all()