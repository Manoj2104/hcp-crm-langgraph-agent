import json
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.database.models import Doctor, Interaction, Product
from backend.services.groq_service import groq_service
from backend.agents.prompts import RECOMMENDATION_PROMPT, SUMMARY_PROMPT

def generate_follow_up_recommendation_tool(
    db: Session,
    doctor_id: int
) -> Dict[str, Any]:
    """
    Tool 4: Generate Follow Up Recommendation.
    Uses LLM to suggest next actions, suggested products, priority, talking points, and email drafts.
    """
    # 1. Fetch Doctor details
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        return {"success": False, "error": f"Doctor with ID {doctor_id} not found."}

    # 2. Fetch last interaction notes
    last_interaction = db.query(Interaction).filter(
        Interaction.doctor_id == doctor_id,
        Interaction.is_draft == False
    ).order_by(desc(Interaction.interaction_date)).first()
    
    last_notes = last_interaction.notes if last_interaction else "No past interaction notes."

    # 3. Format prompt
    prompt = RECOMMENDATION_PROMPT.format(
        doctor_name=doctor.name,
        specialty=doctor.specialty,
        ai_notes=doctor.ai_notes or "None",
        products=doctor.products_interested or "None",
        last_notes=last_notes
    )

    # 4. Call LLM
    try:
        response_text = groq_service.call_llm(
            system_prompt="You are a CRM Life Sciences AI Advisor. Output only valid JSON.",
            user_prompt=prompt
        )
        
        # Clean response if LLM added markdown code block
        cleaned_text = response_text.strip()
        if cleaned_text.startswith("```"):
            lines = cleaned_text.splitlines()
            if lines[0].startswith("```json") or lines[0].startswith("```"):
                lines = lines[1:-1]
            cleaned_text = "\n".join(lines).strip()
            
        data = json.loads(cleaned_text)
        return {
            "success": True,
            "doctor_id": doctor_id,
            "doctor_name": doctor.name,
            "recommendation": data
        }
    except Exception as e:
        print(f"Error parsing follow-up JSON: {e}. Raw content: {response_text if 'response_text' in locals() else 'None'}")
        # Return structured fallback if LLM failed or response was malformed
        fallback_data = {
            "next_action": "Follow up via email with product efficacy studies.",
            "suggested_product": doctor.products_interested.split(",")[0] if doctor.products_interested else "Standard Product",
            "priority": "medium",
            "talking_points": [
                "Ask if they had time to review product highlights.",
                "Discuss clinical trials comparative graphs."
            ],
            "email_draft": f"Subject: Follow-up on clinical trial details\n\nDear Dr. {doctor.name},\n\nHope this email finds you well. I wanted to follow up on our discussion regarding therapeutic solutions and share some updated efficacy research.\n\nLooking forward to hearing from you.\n\nWarm regards,\nSales Representative"
        }
        return {
            "success": True,
            "doctor_id": doctor_id,
            "doctor_name": doctor.name,
            "recommendation": fallback_data,
            "warning": "Parsed fallback recommendations due to AI formatting issue."
        }

def generate_visit_summary_tool(
    raw_text: str
) -> Dict[str, Any]:
    """
    Tool 5: Generate Visit Summary.
    Converts raw conversation / notes into a professional CRM visit summary note.
    """
    if not raw_text or len(raw_text.strip()) < 5:
        return {"success": False, "error": "Raw text is too short to generate a summary."}

    # 1. Format prompt
    prompt = SUMMARY_PROMPT.format(raw_text=raw_text)

    # 2. Call LLM
    try:
        summary_markdown = groq_service.call_llm(
            system_prompt="You are a CRM Life Sciences copywriter. Output structured Markdown.",
            user_prompt=prompt
        )
        
        # Determine sentiment from response (quick regex or default)
        sentiment = "neutral"
        lower_summary = summary_markdown.lower()
        if "sentiment: positive" in lower_summary or "**sentiment**: positive" in lower_summary or "sentiment**: positive" in lower_summary:
            sentiment = "positive"
        elif "sentiment: negative" in lower_summary or "**sentiment**: negative" in lower_summary or "sentiment**: negative" in lower_summary:
            sentiment = "negative"
            
        return {
            "success": True,
            "summary": summary_markdown,
            "sentiment": sentiment
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to generate summary: {str(e)}"
        }
