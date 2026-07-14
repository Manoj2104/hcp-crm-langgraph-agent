from datetime import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.database.models import Interaction, Doctor, Product, AuditLog

def calculate_quality_score(interaction: Interaction) -> float:
    # A simple score between 1 and 10 based on filled fields
    score = 2.0  # base score
    if interaction.objectives and len(interaction.objectives) > 10:
        score += 2.0
    if interaction.notes and len(interaction.notes) > 20:
        score += 2.0
    if interaction.objections and len(interaction.objections) > 5:
        score += 1.5
    if interaction.next_action_notes and len(interaction.next_action_notes) > 10:
        score += 1.5
    if interaction.competitor_mentioned:
        score += 1.0
    return min(10.0, score)

def log_interaction_tool(
    db: Session,
    user_id: int,
    doctor_id: int,
    interaction_type: str,
    duration_minutes: int,
    interaction_date: datetime,
    objectives: Optional[str] = None,
    notes: Optional[str] = None,
    competitor_mentioned: Optional[str] = None,
    objections: Optional[str] = None,
    next_follow_up_date: Optional[datetime] = None,
    next_action_notes: Optional[str] = None,
    sentiment: Optional[str] = "neutral",
    summary: Optional[str] = None,
    product_ids: Optional[List[int]] = None
) -> Dict[str, Any]:
    """
    Tool 1: Log Interaction.
    Captures interaction details, saves them in Postgres, updates the Doctor's last visit metrics.
    """
    # 1. Verify doctor exists
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        return {"success": False, "error": f"Doctor with ID {doctor_id} not found."}

    # 2. Create interaction record
    db_interaction = Interaction(
        doctor_id=doctor_id,
        user_id=user_id,
        interaction_date=interaction_date or datetime.utcnow(),
        interaction_type=interaction_type,
        duration_minutes=duration_minutes,
        objectives=objectives,
        notes=notes,
        competitor_mentioned=competitor_mentioned,
        objections=objections,
        next_follow_up_date=next_follow_up_date,
        next_action_notes=next_action_notes,
        sentiment=sentiment or "neutral",
        summary=summary,
        is_draft=False
    )

    # Attach products discussed
    if product_ids:
        products = db.query(Product).filter(Product.id.in_(product_ids)).all()
        db_interaction.products = products

    # Calculate quality score
    db_interaction.quality_score = calculate_quality_score(db_interaction)

    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)

    # 3. Update Doctor stats
    doctor.last_visit = db_interaction.interaction_date
    doctor.interaction_count += 1
    if next_follow_up_date:
        doctor.next_follow_up = next_follow_up_date
        
        # Create an automatic follow-up task in Tasks table
        from backend.database.models import Task
        existing_task = db.query(Task).filter(
            Task.doctor_id == doctor_id,
            Task.user_id == user_id,
            Task.due_date == next_follow_up_date,
            Task.status == "pending"
        ).first()
        if not existing_task:
            follow_up_task = Task(
                user_id=user_id,
                doctor_id=doctor_id,
                title=f"Follow-up with Dr. {doctor.name}",
                description=next_action_notes or f"Follow-up regarding discussed products ({', '.join([p.name for p in db_interaction.products]) or 'Product X'}).",
                due_date=next_follow_up_date,
                priority="medium",
                status="pending"
            )
            db.add(follow_up_task)
        
    # Append key summaries to AI notes
    new_note = f"[{db_interaction.interaction_date.strftime('%Y-%m-%d')}] Discussed products: {', '.join([p.name for p in db_interaction.products])}. Summary: {summary or 'N/A'}\n"
    if doctor.ai_notes:
        doctor.ai_notes = new_note + doctor.ai_notes
    else:
        doctor.ai_notes = new_note
        
    db.commit()

    # Log action in audits
    audit = AuditLog(
        user_id=user_id,
        action="INTERACTION_LOGGED",
        details=f"Logged interaction {db_interaction.id} for Dr. {doctor.name}"
    )
    db.add(audit)
    db.commit()

    return {
        "success": True,
        "interaction_id": db_interaction.id,
        "quality_score": db_interaction.quality_score,
        "doctor_name": doctor.name,
        "message": f"Successfully logged interaction with Dr. {doctor.name}."
    }

def edit_interaction_tool(
    db: Session,
    user_id: int,
    interaction_id: int,
    updates: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Tool 2: Edit Interaction.
    Locates an interaction in DB and applies updates (e.g. changing follow up date or notes).
    """
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        return {"success": False, "error": f"Interaction with ID {interaction_id} not found."}

    # Verify doctor is connected
    doctor = db.query(Doctor).filter(Doctor.id == interaction.doctor_id).first()

    # Apply updates
    fields_updated = []
    
    # Map input update keys to DB fields
    for key, val in updates.items():
        if hasattr(interaction, key):
            # Parse dates
            if "date" in key and isinstance(val, str) and val:
                try:
                    val = datetime.strptime(val.split("T")[0], "%Y-%m-%d")
                except:
                    pass
            setattr(interaction, key, val)
            fields_updated.append(key)
            
            # If next follow up is updated, mirror it to doctor info
            if key == "next_follow_up_date" and doctor:
                doctor.next_follow_up = val

    # Recalculate quality score
    interaction.quality_score = calculate_quality_score(interaction)
    db.commit()
    db.refresh(interaction)

    # Log action
    audit = AuditLog(
        user_id=user_id,
        action="INTERACTION_UPDATED",
        details=f"Updated interaction {interaction.id} fields: {', '.join(fields_updated)}"
    )
    db.add(audit)
    db.commit()

    return {
        "success": True,
        "interaction_id": interaction.id,
        "fields_updated": fields_updated,
        "message": f"Successfully updated fields ({', '.join(fields_updated)}) for interaction on {interaction.interaction_date.strftime('%Y-%m-%d')}."
    }
