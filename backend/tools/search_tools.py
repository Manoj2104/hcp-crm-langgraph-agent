from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_
from backend.database.models import Doctor, Hospital, Interaction, Task, Product

def search_hcp_tool(
    db: Session,
    query_str: str
) -> Dict[str, Any]:
    """
    Tool 3: Search HCP.
    Searches doctors by doctor name, hospital name, city, specialty.
    Returns doctor profile, interaction history, products discussed, and pending tasks.
    """
    if not query_str:
        return {"success": False, "error": "Search query cannot be empty."}
        
    search_filter = f"%{query_str}%"
    
    # Query matching Doctors
    doctors = db.query(Doctor).join(Doctor.hospital, isouter=True).filter(
        or_(
            Doctor.name.ilike(search_filter),
            Doctor.specialty.ilike(search_filter),
            Doctor.city.ilike(search_filter),
            Doctor.state.ilike(search_filter),
            Hospital.name.ilike(search_filter)
        )
    ).all()
    
    if not doctors:
        return {
            "success": True,
            "results": [],
            "message": f"No Healthcare Professionals found matching '{query_str}'."
        }
        
    results = []
    for doc in doctors:
        # Fetch interactions
        interactions = db.query(Interaction).filter(
            Interaction.doctor_id == doc.id,
            Interaction.is_draft == False
        ).order_by(Interaction.interaction_date.desc()).limit(5).all()
        
        history = []
        products_discussed_names = set()
        for intr in interactions:
            history.append({
                "id": intr.id,
                "date": intr.interaction_date.strftime("%Y-%m-%d"),
                "type": intr.interaction_type,
                "summary": intr.summary,
                "sentiment": intr.sentiment
            })
            for p in intr.products:
                products_discussed_names.add(p.name)
                
        # Fetch pending tasks
        tasks = db.query(Task).filter(
            Task.doctor_id == doc.id,
            Task.status == "pending"
        ).all()
        
        pending_tasks = []
        for t in tasks:
            pending_tasks.append({
                "id": t.id,
                "title": t.title,
                "due_date": t.due_date.strftime("%Y-%m-%d"),
                "priority": t.priority
            })
            
        results.append({
            "doctor_id": doc.id,
            "name": doc.name,
            "specialty": doc.specialty,
            "hospital": doc.hospital.name if doc.hospital else "N/A",
            "city": doc.city,
            "state": doc.state,
            "phone": doc.phone,
            "email": doc.email,
            "interaction_count": doc.interaction_count,
            "last_visit": doc.last_visit.strftime("%Y-%m-%d") if doc.last_visit else None,
            "next_follow_up": doc.next_follow_up.strftime("%Y-%m-%d") if doc.next_follow_up else None,
            "products_interested": doc.products_interested,
            "products_discussed": list(products_discussed_names),
            "recent_interactions": history,
            "pending_tasks": pending_tasks,
            "ai_notes": doc.ai_notes
        })
        
    return {
        "success": True,
        "results": results,
        "message": f"Found {len(results)} matching Healthcare Professional(s)."
    }
