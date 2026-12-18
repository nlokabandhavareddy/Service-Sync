from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone

from app.database import get_db
from app.models import Wallet, WalletTransaction, User
from app.schemas import WalletResponse, WalletTransactionResponse, WalletTransactionCreate
from app.auth import get_current_user

router = APIRouter(
    prefix="/wallets",
    tags=["Wallets"]
)

def get_or_create_wallet(db: Session, user_id: int):
    wallet = db.query(Wallet).filter(Wallet.user_id == user_id).first()
    if not wallet:
        wallet = Wallet(user_id=user_id, balance=0.0)
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
    return wallet

@router.get("/me", response_model=WalletResponse)
def get_my_wallet(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return get_or_create_wallet(db, current_user.id)

@router.get("/me/transactions", response_model=List[WalletTransactionResponse])
def get_my_transactions(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    wallet = get_or_create_wallet(db, current_user.id)
    transactions = db.query(WalletTransaction).filter(WalletTransaction.wallet_id == wallet.id).order_by(WalletTransaction.created_at.desc()).all()
    return transactions

@router.post("/payout", response_model=WalletTransactionResponse)
def request_payout(amount: float, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
        
    wallet = get_or_create_wallet(db, current_user.id)
    if wallet.balance < amount:
        raise HTTPException(status_code=400, detail="Insufficient funds")
        
    wallet.balance -= amount
    wallet.updated_at = datetime.now(timezone.utc)
    
    transaction = WalletTransaction(
        wallet_id=wallet.id,
        amount=-amount,
        transaction_type="withdrawal",
        description="Payout requested",
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction

# Admin endpoints
@router.post("/admin/credit", response_model=WalletTransactionResponse)
def admin_credit_wallet(user_id: int, transaction_data: WalletTransactionCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can credit wallets")
        
    if transaction_data.amount <= 0:
        raise HTTPException(status_code=400, detail="Credit amount must be positive")
        
    wallet = get_or_create_wallet(db, user_id)
    wallet.balance += transaction_data.amount
    wallet.updated_at = datetime.now(timezone.utc)
    
    transaction = WalletTransaction(
        wallet_id=wallet.id,
        amount=transaction_data.amount,
        transaction_type=transaction_data.transaction_type,
        description=transaction_data.description,
        reference_id=transaction_data.reference_id
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction
