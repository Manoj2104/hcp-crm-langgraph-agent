from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc

from backend.database.connection import get_db
from backend.database.models import Doctor, Hospital, User, AuditLog, Task, Interaction
from backend.api.auth import get_current_user
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/api/doctors", tags=["Doctors (HCPs)"])

# Pydantic schemas
class HospitalOut(BaseModel):
    id: int
    name: str
    city: str
    state: str
    address: Optional[str] = None
    phone: Optional[str] = None

    class Config:
        from_attributes = True

class DoctorOut(BaseModel):
    id: int
    name: str
    specialty: str
    hospital_id: Optional[int]
    hospital: Optional[HospitalOut]
    city: str
    state: str
    phone: Optional[str]
    email: Optional[str]
    products_interested: Optional[str]
    last_visit: Optional[datetime]
    next_follow_up: Optional[datetime]
    interaction_count: int
    ai_notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class DoctorCreate(BaseModel):
    name: str
    specialty: str
    hospital_id: Optional[int] = None
    hospital_name: Optional[str] = None
    city: str
    state: str
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    products_interested: Optional[str] = None


class HospitalCreate(BaseModel):
    name: str
    city: str
    state: str
    address: Optional[str] = None
    phone: Optional[str] = None

# Endpoints
@router.get("", response_model=List[DoctorOut])
def get_doctors(
    search: Optional[str] = Query(None, description="Search by name, city, specialty"),
    specialty: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    hospital_id: Optional[int] = Query(None),
    sort_by: str = Query("name", description="name, last_visit, next_follow_up, interaction_count"),
    order: str = Query("asc", description="asc, desc"),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Doctor)
    
    if search:
        search_filter = f"%{search}%"
        query = query.join(Doctor.hospital, isouter=True).filter(
            or_(
                Doctor.name.ilike(search_filter),
                Doctor.specialty.ilike(search_filter),
                Doctor.city.ilike(search_filter),
                Doctor.state.ilike(search_filter),
                Hospital.name.ilike(search_filter)
            )
        )
    
    if specialty:
        query = query.filter(Doctor.specialty == specialty)
    if city:
        query = query.filter(Doctor.city == city)
    if hospital_id:
        query = query.filter(Doctor.hospital_id == hospital_id)
        
    # Sorting
    sort_column = getattr(Doctor, sort_by, Doctor.name)
    if order == "desc":
        query = query.order_by(desc(sort_column))
    else:
        query = query.order_by(asc(sort_column))
        
    return query.offset(skip).limit(limit).all()

@router.get("/hospitals", response_model=List[HospitalOut])
def get_hospitals(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Hospital).order_by(Hospital.name).all()

@router.post("/hospitals", response_model=HospitalOut, status_code=status.HTTP_201_CREATED)
def create_hospital(hospital_in: HospitalCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_hosp = db.query(Hospital).filter(Hospital.name == hospital_in.name).first()
    if db_hosp:
        raise HTTPException(status_code=400, detail="Hospital name already exists")
    
    new_hosp = Hospital(**hospital_in.model_dump())
    db.add(new_hosp)
    db.commit()
    db.refresh(new_hosp)
    return new_hosp

@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(doctor_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.post("", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(doctor_in: DoctorCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    hospital_id = doctor_in.hospital_id
    if not hospital_id and doctor_in.hospital_name:
        # Check if hospital exists
        hosp = db.query(Hospital).filter(Hospital.name.ilike(doctor_in.hospital_name)).first()
        if not hosp:
            hosp = Hospital(name=doctor_in.hospital_name, city=doctor_in.city, state=doctor_in.state)
            db.add(hosp)
            db.commit()
            db.refresh(hosp)
        hospital_id = hosp.id
    elif hospital_id:
        hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise HTTPException(status_code=404, detail="Hospital not found")
            
    doc_data = doctor_in.model_dump(exclude={"hospital_name"})
    doc_data["hospital_id"] = hospital_id

    new_doc = Doctor(**doc_data)
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="DOCTOR_CREATED",
        details=f"Created HCP {new_doc.name} ({new_doc.specialty})"
    )
    db.add(audit)
    db.commit()
    
    return new_doc

@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: int,
    doctor_in: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    hospital_id = doctor_in.hospital_id
    if not hospital_id and doctor_in.hospital_name:
        hosp = db.query(Hospital).filter(Hospital.name.ilike(doctor_in.hospital_name)).first()
        if not hosp:
            hosp = Hospital(name=doctor_in.hospital_name, city=doctor_in.city, state=doctor_in.state)
            db.add(hosp)
            db.commit()
            db.refresh(hosp)
        hospital_id = hosp.id
    elif hospital_id:
        hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise HTTPException(status_code=404, detail="Hospital not found")
            
    doc_data = doctor_in.model_dump(exclude={"hospital_name"})
    doc_data["hospital_id"] = hospital_id

    for key, val in doc_data.items():
        setattr(doctor, key, val)
        
    doctor.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(doctor)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="DOCTOR_UPDATED",
        details=f"Updated HCP {doctor.name} ({doctor.specialty})"
    )
    db.add(audit)
    db.commit()
    
    return doctor


@router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(doctor_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    doctor_name = doctor.name
    
    # First delete associated tasks and interactions if foreign key cascade is restricted on connection
    db.query(Task).filter(Task.doctor_id == doctor_id).delete(synchronize_session=False)
    
    # Association cleanup
    sub_interactions = db.query(Interaction.id).filter(Interaction.doctor_id == doctor_id).subquery()
    from backend.database.models import interaction_product_association
    db.execute(
        interaction_product_association.delete().where(
            interaction_product_association.c.interaction_id.in_(sub_interactions)
        )
    )
    
    db.query(Interaction).filter(Interaction.doctor_id == doctor_id).delete(synchronize_session=False)
    
    db.delete(doctor)
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="DOCTOR_DELETED",
        details=f"Deleted HCP {doctor_name}"
    )
    db.add(audit)
    db.commit()
    
    return None

