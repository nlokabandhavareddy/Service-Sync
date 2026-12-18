from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import ServiceCenter

router = APIRouter(
    prefix="/service-centers",
    tags=["Service Centers"]
)

@router.get("/")
def get_service_centers(db: Session = Depends(get_db)):
    centers = db.query(ServiceCenter).all()
    return [
        {
            "id": center.id,
            "name": center.name,
            "type": "Car & Bike Repair",
            "rating": center.rating or 4.5,
            "reviews": center.rating_count or 120,
            "distance": "2.5 km",
            "price": "Starts at \u20b9199",
            "image": center.image_url or "https://images.unsplash.com/photo-1613214149922-f1809c99b414?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
        }
        for center in centers
    ]

@router.get("/{center_id}")
def get_service_center(center_id: int, db: Session = Depends(get_db)):
    from fastapi import HTTPException
    center = db.query(ServiceCenter).filter(ServiceCenter.id == center_id).first()
    if not center:
        raise HTTPException(status_code=404, detail="Service Center not found")
    return {
        "id": center.id,
        "name": center.name,
        "type": "Car & Bike Repair",
        "rating": center.rating or 4.5,
        "reviews": center.rating_count or 120,
        "distance": "2.5 km",
        "price": "Starts at \u20b9199",
        "image": center.image_url or "https://images.unsplash.com/photo-1613214149922-f1809c99b414?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
    }
