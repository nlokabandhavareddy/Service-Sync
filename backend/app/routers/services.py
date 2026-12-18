from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import ServiceCatalog, ServiceCategory, User
from app.schemas import ServiceCatalogCreate, ServiceCatalogResponse
from app.auth import get_current_user

router = APIRouter(
    prefix="/services",
    tags=["Services"]
)

@router.post("/", response_model=ServiceCatalogResponse)
def create_service(service: ServiceCatalogCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create services")
    
    # Check if category exists
    category = db.query(ServiceCategory).filter(ServiceCategory.id == service.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
        
    new_service = ServiceCatalog(**service.model_dump())
    db.add(new_service)
    db.commit()
    db.refresh(new_service)
    return new_service

@router.get("/", response_model=List[ServiceCatalogResponse])
def get_services(category_id: int = None, db: Session = Depends(get_db)):
    query = db.query(ServiceCatalog)
    if category_id:
        query = query.filter(ServiceCatalog.category_id == category_id)
    return query.all()

@router.get("/{id}", response_model=ServiceCatalogResponse)
def get_service(id: int, db: Session = Depends(get_db)):
    service = db.query(ServiceCatalog).filter(ServiceCatalog.id == id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/{id}", response_model=ServiceCatalogResponse)
def update_service(id: int, service_update: ServiceCatalogCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update services")
        
    service = db.query(ServiceCatalog).filter(ServiceCatalog.id == id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Check if new category exists
    if service.category_id != service_update.category_id:
        category = db.query(ServiceCategory).filter(ServiceCategory.id == service_update.category_id).first()
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
            
    for key, value in service_update.model_dump(exclude_unset=True).items():
        setattr(service, key, value)
        
    db.commit()
    db.refresh(service)
    return service

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_service(id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete services")
        
    service = db.query(ServiceCatalog).filter(ServiceCatalog.id == id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    db.delete(service)
    db.commit()
    return None
