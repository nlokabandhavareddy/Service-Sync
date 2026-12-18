from pydantic import BaseModel, EmailStr
from typing import Optional


# -----------------------------
# User Registration
# -----------------------------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str


# -----------------------------
# User Login
# -----------------------------
class UserLogin(BaseModel):
    email: str
    password: str

class PushTokenUpdate(BaseModel):
    token: str

class UserPasswordChange(BaseModel):
    current_password: str
    new_password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None


# -----------------------------
# User Response
# -----------------------------
class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    role: str

    class Config:
        from_attributes = True

# -----------------------------
# Vehicle Schemas
# -----------------------------
class VehicleBase(BaseModel):
    make: str
    model: str
    year: int
    license_plate: str

class VehicleCreate(VehicleBase):
    pass

class VehicleResponse(VehicleBase):
    id: int
    user_id: int
    image_url: Optional[str] = None

    class Config:
        from_attributes = True

# -----------------------------
# Booking Schemas
# -----------------------------
from datetime import datetime
from typing import Optional

class BookingBase(BaseModel):
    vehicle_id: int
    service_type: str
    date: datetime
    notes: Optional[str] = None
    mechanic_id: Optional[int] = None

class BookingCreate(BookingBase):
    pass

class BookingResponse(BookingBase):
    id: int
    user_id: int
    status: str
    estimated_completion: Optional[datetime] = None
    vehicle: Optional[VehicleResponse] = None
    mechanic: Optional[UserResponse] = None

    class Config:
        from_attributes = True

# -----------------------------
# Tracking Schemas
# -----------------------------
class TrackingBase(BaseModel):
    booking_id: int
    status: str
    description: Optional[str] = None

class TrackingCreate(TrackingBase):
    pass

class TrackingResponse(TrackingBase):
    id: int
    timestamp: datetime

    class Config:
        from_attributes = True

class LiveLocationCreate(BaseModel):
    booking_id: int
    latitude: float
    longitude: float

class LiveLocationResponse(LiveLocationCreate):
    id: int
    timestamp: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Payment Schemas
# -----------------------------
class PaymentBase(BaseModel):
    booking_id: int
    amount: float
    payment_method: Optional[str] = None

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    id: int
    status: str
    transaction_id: Optional[str] = None

    class Config:
        from_attributes = True

# -----------------------------
# Review Schemas
# -----------------------------
class ReviewBase(BaseModel):
    booking_id: int
    rating: int
    comment: Optional[str] = None

class ReviewCreate(ReviewBase):
    pass

class ReviewResponse(ReviewBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

# -----------------------------
# Notification Schemas
# -----------------------------
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Chat Schemas
# -----------------------------
class ChatMessageCreate(BaseModel):
    message: str
    receiver_id: Optional[int] = None
    booking_id: Optional[int] = None

class ChatMessageResponse(BaseModel):
    id: int
    sender_id: int
    receiver_id: Optional[int] = None
    booking_id: Optional[int] = None
    message: str
    timestamp: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Approval Schemas
# -----------------------------
class ApprovalBase(BaseModel):
    booking_id: int
    title: str
    description: Optional[str] = None
    cost: float
    photo_url: Optional[str] = None

class ApprovalCreate(ApprovalBase):
    pass

class ApprovalResponse(ApprovalBase):
    id: int
    mechanic_id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class ApprovalUpdate(BaseModel):
    status: str

# -----------------------------
# PartUsed Schemas
# -----------------------------
class PartUsedBase(BaseModel):
    booking_id: int
    name: str
    quantity: int
    price_per_unit: float

class PartUsedCreate(PartUsedBase):
    pass

class PartUsedResponse(PartUsedBase):
    id: int
    total_price: float
    added_at: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Invoice Schemas
# -----------------------------
class InvoiceBase(BaseModel):
    booking_id: int
    total_labor: float
    total_parts: float
    tax: float

class InvoiceCreate(InvoiceBase):
    pass

class InvoiceResponse(InvoiceBase):
    id: int
    grand_total: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Service Center Schemas
# -----------------------------
class ServiceCenterBase(BaseModel):
    name: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    image_url: Optional[str] = None

class ServiceCenterCreate(ServiceCenterBase):
    pass

class ServiceCenterResponse(ServiceCenterBase):
    id: int
    rating: float
    rating_count: int
    created_at: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Service Category Schemas
# -----------------------------
class ServiceCategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon_name: Optional[str] = None

class ServiceCategoryCreate(ServiceCategoryBase):
    pass

class ServiceCategoryResponse(ServiceCategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# -----------------------------
# Service Catalog Schemas
# -----------------------------
class ServiceCatalogBase(BaseModel):
    category_id: int
    name: str
    description: Optional[str] = None
    base_price: float
    estimated_duration_mins: Optional[int] = 60

class ServiceCatalogCreate(ServiceCatalogBase):
    pass

class ServiceCatalogResponse(ServiceCatalogBase):
    id: int
    created_at: datetime
    category: Optional[ServiceCategoryResponse] = None

    class Config:
        from_attributes = True

# -----------------------------
# Wallet Schemas
# -----------------------------
class WalletBase(BaseModel):
    user_id: int
    balance: float

class WalletResponse(WalletBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class WalletTransactionBase(BaseModel):
    wallet_id: int
    amount: float
    transaction_type: str
    description: Optional[str] = None
    reference_id: Optional[str] = None

class WalletTransactionCreate(WalletTransactionBase):
    pass

class WalletTransactionResponse(WalletTransactionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True