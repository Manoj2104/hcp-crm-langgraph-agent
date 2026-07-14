from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.database.connection import get_db
from backend.database.models import Interaction, Doctor, Product, User, AuditLog, Hospital
from backend.api.auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/api/interactions", tags=["Interactions"])

# Pydantic schemas
class ProductOut(BaseModel):
    id: int
    name: str
    therapeutic_area: Optional[str]
    description: Optional[str]

    class Config:
        from_attributes = True

class ProductCreate(BaseModel):
    name: str
    therapeutic_area: Optional[str] = None
    description: Optional[str] = None

class DoctorBrief(BaseModel):
    id: int
    name: str
    specialty: str
    city: str
    
    class Config:
        from_attributes = True

class InteractionOut(BaseModel):
    id: int
    doctor_id: int
    doctor: DoctorBrief
    user_id: int
    interaction_date: datetime
    interaction_type: str
    duration_minutes: int
    objectives: Optional[str]
    notes: Optional[str]
    competitor_mentioned: Optional[str]
    objections: Optional[str]
    next_follow_up_date: Optional[datetime]
    next_action_notes: Optional[str]
    quality_score: float
    sentiment: Optional[str]
    summary: Optional[str]
    is_draft: bool
    created_at: datetime
    products: List[ProductOut]

    class Config:
        from_attributes = True

class InteractionCreateStructured(BaseModel):
    doctor_id: int
    interaction_date: Optional[datetime] = None
    interaction_type: str
    duration_minutes: int
    products_discussed: List[int]  # List of product IDs
    objectives: Optional[str] = None
    notes: Optional[str] = None
    competitor_mentioned: Optional[str] = None
    objections: Optional[str] = None
    next_follow_up_date: Optional[datetime] = None
    next_action_notes: Optional[str] = None

class InteractionCreateDraft(BaseModel):
    doctor_id: int
    interaction_date: Optional[datetime] = None
    interaction_type: Optional[str] = None
    duration_minutes: Optional[int] = None
    products_discussed: Optional[List[int]] = None
    objectives: Optional[str] = None
    notes: Optional[str] = None
    competitor_mentioned: Optional[str] = None
    objections: Optional[str] = None
    next_follow_up_date: Optional[datetime] = None
    next_action_notes: Optional[str] = None

# We import the graph run function later dynamically to prevent circular dependencies
# or define a wrapper here that we can connect to.

@router.get("", response_model=List[InteractionOut])
def get_interactions(
    doctor_id: Optional[int] = Query(None),
    is_draft: Optional[bool] = Query(None),
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Interaction)
    if doctor_id is not None:
        query = query.filter(Interaction.doctor_id == doctor_id)
    if is_draft is not None:
        query = query.filter(Interaction.is_draft == is_draft)
    
    # Sort by date descending
    query = query.order_by(desc(Interaction.interaction_date))
    return query.limit(limit).all()

@router.get("/products", response_model=List[ProductOut])
def get_products(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Product).order_by(Product.name).all()

@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(product_in: ProductCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_prod = db.query(Product).filter(Product.name == product_in.name).first()
    if db_prod:
        raise HTTPException(status_code=400, detail="Product name already exists")
    new_prod = Product(**product_in.model_dump())
    db.add(new_prod)
    db.commit()
    db.refresh(new_prod)
    return new_prod

@router.get("/{interaction_id}", response_model=InteractionOut)
def get_interaction(interaction_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction

@router.post("/draft", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def save_draft(
    interaction_in: InteractionCreateDraft,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify doctor exists
    doctor = db.query(Doctor).filter(Doctor.id == interaction_in.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    db_interaction = Interaction(
        doctor_id=interaction_in.doctor_id,
        user_id=current_user.id,
        interaction_date=interaction_in.interaction_date or datetime.utcnow(),
        interaction_type=interaction_in.interaction_type or "in_person",
        duration_minutes=interaction_in.duration_minutes or 15,
        objectives=interaction_in.objectives,
        notes=interaction_in.notes,
        competitor_mentioned=interaction_in.competitor_mentioned,
        objections=interaction_in.objections,
        next_follow_up_date=interaction_in.next_follow_up_date,
        next_action_notes=interaction_in.next_action_notes,
        is_draft=True
    )
    
    if interaction_in.products_discussed:
        products = db.query(Product).filter(Product.id.in_(interaction_in.products_discussed)).all()
        db_interaction.products = products
        
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="INTERACTION_DRAFT_SAVED",
        details=f"Saved draft interaction with Dr. {doctor.name}"
    )
    db.add(audit)
    db.commit()
    
    return db_interaction

@router.post("", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def submit_structured_root(
    interaction_in: InteractionCreateStructured,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return submit_structured(interaction_in, db, current_user)

@router.post("/structured", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def submit_structured(
    interaction_in: InteractionCreateStructured,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # For structured submit, we route it to the LangGraph executor to process validation,
    # generate LLM summary, perform sentiment/objection analysis, score the interaction,
    # and save it to the DB.
    # To prevent circular import, we import the graph workflow runner inline.
    from backend.agents.graph import run_structured_workflow
    
    try:
        # Run through LangGraph
        result = run_structured_workflow(interaction_in.model_dump(), current_user.id, db)
        if not result or "interaction_id" not in result:
            raise HTTPException(status_code=500, detail="LangGraph execution failed to save the interaction.")
        
        interaction_id = result["interaction_id"]
        db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not db_interaction:
             raise HTTPException(status_code=404, detail="Interaction created by LangGraph was not found in DB.")
             
        return db_interaction
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"AI Workflow Error: {str(e)}")

@router.delete("/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(
    interaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
        
    db.delete(interaction)
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="INTERACTION_DELETED",
        details=f"Deleted interaction ID {interaction_id}"
    )
    db.add(audit)
    db.commit()
    
    return None
