from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.database.connection import get_db
from backend.database.models import Task, Doctor, User, AuditLog
from backend.api.auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

# Pydantic schemas
class DoctorBrief(BaseModel):
    id: int
    name: str
    specialty: str
    
    class Config:
        from_attributes = True

class TaskOut(BaseModel):
    id: int
    user_id: int
    doctor_id: int
    doctor: DoctorBrief
    title: str
    description: Optional[str]
    due_date: datetime
    priority: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class TaskCreate(BaseModel):
    doctor_id: int
    title: str
    description: Optional[str] = None
    due_date: datetime
    priority: str = "medium" # low, medium, high
    status: str = "pending"

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None
    description: Optional[str] = None

@router.get("", response_model=List[TaskOut])
def get_tasks(
    status_filter: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task).filter(Task.user_id == current_user.id)
    if status_filter:
        query = query.filter(Task.status == status_filter)
    return query.order_by(desc(Task.due_date)).all()

@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    doctor = db.query(Doctor).filter(Doctor.id == task_in.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    db_task = Task(
        user_id=current_user.id,
        doctor_id=task_in.doctor_id,
        title=task_in.title,
        description=task_in.description,
        due_date=task_in.due_date,
        priority=task_in.priority,
        status=task_in.status
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="TASK_CREATED",
        details=f"Created task: {db_task.title} for Dr. {doctor.name}"
    )
    db.add(audit)
    db.commit()
    
    return db_task

@router.put("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    task_in: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found or unauthorized")
        
    for key, val in task_in.model_dump(exclude_unset=True).items():
        setattr(task, key, val)
        
    db.commit()
    db.refresh(task)
    return task

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found or unauthorized")
        
    db.delete(task)
    db.commit()
    return None

@router.patch("/{task_id}/status", response_model=TaskOut)
def toggle_task_status(
    task_id: int,
    status: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found or unauthorized")
        
    task.status = status
    db.commit()
    db.refresh(task)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="TASK_STATUS_UPDATED",
        details=f"Updated task: {task.title} status to {status}"
    )
    db.add(audit)
    db.commit()
    
    return task

