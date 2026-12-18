from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import engine, Base
from app import models

from app.routers import users, vehicles, bookings, tracking, payments, reviews, reports, admin, notifications, chat, approvals, parts, invoices, service_centers, ai, categories, services, wallets

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ServiceSync API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for development
    allow_credentials=False,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

os.makedirs("app/uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="app/uploads"), name="uploads")

app.include_router(users.router)
app.include_router(vehicles.router)
app.include_router(bookings.router)
app.include_router(tracking.router)
app.include_router(payments.router)
app.include_router(ai.router)
app.include_router(reviews.router)
app.include_router(reports.router)
app.include_router(admin.router)
app.include_router(notifications.router)
app.include_router(chat.router)
app.include_router(approvals.router)
app.include_router(parts.router)
app.include_router(invoices.router)
app.include_router(service_centers.router)
app.include_router(categories.router)
app.include_router(services.router)
app.include_router(wallets.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to ServiceSync Backend"
    }
    