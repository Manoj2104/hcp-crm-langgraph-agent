import json
from datetime import datetime
from typing import Dict, Any, List
from sqlalchemy.orm import Session

from langgraph.graph import StateGraph, END

from backend.agents.state import AgentState
from backend.agents.prompts import INTENT_DETECTOR_PROMPT, ENTITY_EXTRACTOR_PROMPT
from backend.services.groq_service import groq_service

# Import tools
from backend.tools.interaction_tools import log_interaction_tool, edit_interaction_tool
from backend.tools.search_tools import search_hcp_tool
from backend.tools.recommendation_tools import generate_follow_up_recommendation_tool, generate_visit_summary_tool
from backend.database.models import Doctor, Product, Hospital, Interaction

# --- Graph Nodes ---

def intent_detector_node(state: AgentState) -> AgentState:
    """Classifies the user's intent."""
    raw_input = state["raw_input"]
    intent = groq_service.call_llm(
        system_prompt=INTENT_DETECTOR_PROMPT,
        user_prompt=raw_input
    ).strip().lower()
    
    # Sanitize output
    valid_intents = ["log_interaction", "edit_interaction", "search_hcp", "recommend_followup", "summarize_visit", "general"]
    if intent not in valid_intents:
        # Simple fuzzy fallback
        matched = "general"
        for vi in valid_intents:
            if vi in intent:
                matched = vi
                break
        intent = matched
        
    state["intent"] = intent
    return state

def entity_extractor_node(state: AgentState) -> AgentState:
    """Extracts entities if the intent requires data mapping."""
    intent = state["intent"]
    if intent not in ["log_interaction", "edit_interaction", "summarize_visit"]:
        return state # skip extraction for simple searches
        
    raw_input = state["raw_input"]
    current_date_str = datetime.utcnow().strftime("%Y-%m-%d")
    system_prompt = ENTITY_EXTRACTOR_PROMPT.format(current_date=current_date_str)
    
    try:
        response_text = groq_service.call_llm(
            system_prompt=system_prompt,
            user_prompt=raw_input
        )
        
        # Clean response if LLM added markdown code block
        cleaned_text = response_text.strip()
        if cleaned_text.startswith("```"):
            lines = cleaned_text.splitlines()
            if lines[0].startswith("```json") or lines[0].startswith("```"):
                lines = lines[1:-1]
            cleaned_text = "\n".join(lines).strip()
            
        entities = json.loads(cleaned_text)
        state["extracted_entities"] = entities
        state["extracted_json"] = entities
    except Exception as e:
        print(f"Entity extraction failed: {e}")
        state["validation_errors"].append("Could not extract details from conversation.")
        state["extracted_entities"] = {}
        
    return state

def db_validator_node(state: AgentState, db: Session) -> AgentState:
    """Validates extracted doctors, hospitals, and products in the database."""
    entities = state["extracted_entities"]
    if not entities:
        return state
        
    doc_name = entities.get("doctor_name")
    hosp_name = entities.get("hospital_name")
    prod_names = entities.get("products_discussed") or []
    
    # 1. Match Doctor
    if doc_name:
        # Search Doctor (fuzzy case insensitive)
        doctor = db.query(Doctor).filter(Doctor.name.ilike(f"%{doc_name}%")).first()
        if doctor:
            state["matched_doctor_id"] = doctor.id
        else:
            # Create a doctor record on the fly or warn. Let's warn and auto-link to a default doctor or return warning
            state["validation_errors"].append(f"Doctor '{doc_name}' not found in database.")
            # Let's fallback to first doctor in DB if possible so it doesn't crash
            first_doc = db.query(Doctor).first()
            if first_doc:
                state["matched_doctor_id"] = first_doc.id
                state["validation_errors"].append(f"Mapped to nearest available doctor: '{first_doc.name}'.")
    else:
        # If no doctor name extracted, use first available doctor
        first_doc = db.query(Doctor).first()
        if first_doc:
            state["matched_doctor_id"] = first_doc.id
            
    # 2. Match Hospital
    if hosp_name:
        hosp = db.query(Hospital).filter(Hospital.name.ilike(f"%{hosp_name}%")).first()
        if hosp:
            state["matched_hospital_id"] = hosp.id
            
    # 3. Match Products
    product_ids = []
    for pn in prod_names:
        prod = db.query(Product).filter(Product.name.ilike(f"%{pn}%")).first()
        if prod:
            product_ids.append(prod.id)
            
    # If no products matched, match all products in database
    if not product_ids:
        all_prods = db.query(Product).limit(2).all()
        product_ids = [p.id for p in all_prods]
        
    state["product_ids"] = product_ids
    return state

# --- Routing logic ---
def route_by_intent(state: AgentState) -> str:
    intent = state["intent"]
    if intent == "log_interaction":
        return "log_interaction"
    elif intent == "edit_interaction":
        return "edit_interaction"
    elif intent == "search_hcp":
        return "search_hcp"
    elif intent == "recommend_followup":
        return "recommend_followup"
    elif intent == "summarize_visit":
        return "summarize_visit"
    else:
        return "general"

# --- Tool Execution Nodes ---

def run_log_interaction_node(state: AgentState, db: Session) -> AgentState:
    entities = state["extracted_entities"]
    doc_id = state["matched_doctor_id"]
    user_id = state["user_id"]
    
    if not doc_id:
        state["output_response"] = "Failed to log interaction: Doctor not found."
        return state
        
    # Generate visit summary from raw_input notes
    raw_notes = state["raw_input"]
    summary_res = generate_visit_summary_tool(raw_notes)
    
    summary_text = summary_res.get("summary", "Interaction summarized successfully.")
    sentiment = summary_res.get("sentiment", "neutral")
    
    # Format date
    date_str = entities.get("interaction_date")
    date_val = None
    if date_str:
        try:
            date_val = datetime.strptime(date_str, "%Y-%m-%d")
        except:
            date_val = datetime.utcnow()
            
    follow_up_str = entities.get("next_follow_up_date")
    follow_up_val = None
    if follow_up_str:
        try:
            follow_up_val = datetime.strptime(follow_up_str, "%Y-%m-%d")
        except:
            pass

    # Call log tool
    res = log_interaction_tool(
        db=db,
        user_id=user_id,
        doctor_id=doc_id,
        interaction_type=entities.get("interaction_type") or "in_person",
        duration_minutes=int(entities.get("duration_minutes") or 15),
        interaction_date=date_val,
        objectives=entities.get("objectives") or f"Standard detail pitch on products.",
        notes=entities.get("notes") or raw_notes,
        competitor_mentioned=entities.get("competitor_mentioned"),
        objections=entities.get("objections"),
        next_follow_up_date=follow_up_val,
        next_action_notes=entities.get("next_action_notes"),
        sentiment=sentiment,
        summary=summary_text,
        product_ids=state["product_ids"]
    )
    
    if res["success"]:
        state["interaction_id"] = res["interaction_id"]
        # Update extracted_json with the actual structured output
        state["extracted_json"] = {
            "doctor_id": doc_id,
            "doctor_name": res["doctor_name"],
            "interaction_type": entities.get("interaction_type") or "in_person",
            "duration_minutes": int(entities.get("duration_minutes") or 15),
            "interaction_date": date_str or datetime.utcnow().strftime("%Y-%m-%d"),
            "objectives": entities.get("objectives") or "Standard detail pitch.",
            "notes": entities.get("notes") or raw_notes,
            "competitor_mentioned": entities.get("competitor_mentioned"),
            "objections": entities.get("objections"),
            "next_follow_up_date": follow_up_str,
            "next_action_notes": entities.get("next_action_notes"),
            "sentiment": sentiment,
            "summary": summary_text,
            "quality_score": res["quality_score"]
        }
        state["output_response"] = f"Logged interaction for Dr. {res['doctor_name']} successfully! CRM note summarized automatically."
    else:
        state["output_response"] = f"Error logging interaction: {res['error']}"
        
    return state

def run_edit_interaction_node(state: AgentState, db: Session) -> AgentState:
    # Example command: "Change follow up to Friday"
    # Find latest interaction for matched doctor
    doc_id = state["matched_doctor_id"]
    user_id = state["user_id"]
    
    if not doc_id:
        state["output_response"] = "Failed to edit interaction: Could not identify Doctor."
        return state
        
    latest_interaction = db.query(Interaction).filter(
        Interaction.doctor_id == doc_id
    ).order_by(Interaction.interaction_date.desc()).first()
    
    if not latest_interaction:
        state["output_response"] = "Could not find any past interactions to edit for this doctor."
        return state
        
    # Check entities for new values (e.g. next_follow_up_date, notes)
    entities = state["extracted_entities"] or {}
    updates = {}
    
    # Match edits in raw text
    raw_text = state["raw_input"].lower()
    if "follow up" in raw_text or "follow-up" in raw_text or "friday" in raw_text or "tuesday" in raw_text:
        if entities.get("next_follow_up_date"):
            updates["next_follow_up_date"] = entities["next_follow_up_date"]
            
    if "note" in raw_text or "discussion" in raw_text:
        if entities.get("notes"):
             updates["notes"] = entities["notes"]
             
    if "objection" in raw_text:
        if entities.get("objections"):
             updates["objections"] = entities["objections"]
             
    if "type" in raw_text:
        if entities.get("interaction_type"):
            updates["interaction_type"] = entities["interaction_type"]
            
    if not updates:
        # Fallback: update whatever was extracted
        for k, v in entities.items():
            if v is not None and k not in ["doctor_name", "hospital_name"]:
                updates[k] = v
                
    if not updates:
        # Forced edit example if nothing parsed but user wants edit
        state["output_response"] = "No specific fields to update were identified. Please clarify, e.g., 'Change follow up to 2026-07-20'."
        return state

    res = edit_interaction_tool(db, user_id, latest_interaction.id, updates)
    if res["success"]:
        state["interaction_id"] = latest_interaction.id
        state["output_response"] = f"Edited interaction for Dr. {latest_interaction.doctor.name} successfully! Fields updated: {', '.join(updates.keys())}."
    else:
        state["output_response"] = f"Failed to edit interaction: {res['error']}"
        
    return state

def run_search_hcp_node(state: AgentState, db: Session) -> AgentState:
    raw_input = state["raw_input"]
    # Extract query keyword by removing search/find verbs
    query_keyword = raw_input.replace("Search", "").replace("search", "").replace("Find", "").replace("find", "").replace("lookup", "").strip()
    
    res = search_hcp_tool(db, query_keyword)
    state["output_response"] = res["message"]
    state["extracted_json"] = {"search_results": res.get("results", [])}
    return state

def run_recommend_followup_node(state: AgentState, db: Session) -> AgentState:
    doc_id = state["matched_doctor_id"]
    if not doc_id:
        state["output_response"] = "Could not generate recommendation: Doctor not identified."
        return state
        
    res = generate_follow_up_recommendation_tool(db, doc_id)
    if res["success"]:
        state["output_response"] = f"Generated next steps recommendation for Dr. {res['doctor_name']}."
        state["extracted_json"] = res["recommendation"]
    else:
        state["output_response"] = f"Failed to generate recommendation: {res['error']}"
    return state

def run_summarize_visit_node(state: AgentState) -> AgentState:
    raw_input = state["raw_input"]
    res = generate_visit_summary_tool(raw_input)
    if res["success"]:
        state["output_response"] = res["summary"]
        state["extracted_json"] = {"summary": res["summary"], "sentiment": res["sentiment"]}
    else:
        state["output_response"] = f"Failed to summarize notes: {res['error']}"
    return state

def run_general_node(state: AgentState) -> AgentState:
    system_prompt = (
        "You are an AI-First CRM healthcare sales companion. A field representative is talking to you.\n"
        "If they say hello or test the system, respond in a helpful, concise, and friendly manner.\n"
        "Explain briefly that you can help them log doctor visits, search HCPs, schedule follow-ups, and summarize notes.\n"
        "If they ask general medical or product questions, answer them accurately and professionally.\n"
        "Keep your response concise (under 4-5 sentences)."
    )
    user_prompt = state["raw_input"]
    
    response_text = groq_service.call_llm(system_prompt, user_prompt)
    state["output_response"] = response_text
    return state


# --- Assemble the Graph ---

def compile_agent_graph(db: Session) -> StateGraph:
    # StateGraph requires dict-like nodes or class-based workflows. We use simple wrappers that inject DB
    workflow = StateGraph(AgentState)

    # 1. Define nodes
    workflow.add_node("intent_detector", intent_detector_node)
    workflow.add_node("entity_extractor", entity_extractor_node)
    workflow.add_node("db_validator", lambda state: db_validator_node(state, db))
    
    workflow.add_node("log_interaction", lambda state: run_log_interaction_node(state, db))
    workflow.add_node("edit_interaction", lambda state: run_edit_interaction_node(state, db))
    workflow.add_node("search_hcp", lambda state: run_search_hcp_node(state, db))
    workflow.add_node("recommend_followup", lambda state: run_recommend_followup_node(state, db))
    workflow.add_node("summarize_visit", run_summarize_visit_node)
    workflow.add_node("general", run_general_node)

    # 2. Add structural flow edges
    workflow.set_entry_point("intent_detector")
    workflow.add_edge("intent_detector", "entity_extractor")
    workflow.add_edge("entity_extractor", "db_validator")
    
    # 3. Add conditional router edge from db_validator
    workflow.add_conditional_edges(
        "db_validator",
        route_by_intent,
        {
            "log_interaction": "log_interaction",
            "edit_interaction": "edit_interaction",
            "search_hcp": "search_hcp",
            "recommend_followup": "recommend_followup",
            "summarize_visit": "summarize_visit",
            "general": "general"
        }
    )

    # 4. Bind output node terminations to END
    workflow.add_edge("log_interaction", END)
    workflow.add_edge("edit_interaction", END)
    workflow.add_edge("search_hcp", END)
    workflow.add_edge("recommend_followup", END)
    workflow.add_edge("summarize_visit", END)
    workflow.add_edge("general", END)

    return workflow.compile()

# --- Entry point executers ---

def run_unstructured_workflow(user_text: str, user_id: int, db: Session) -> Dict[str, Any]:
    """Runs conversational input through LangGraph state machine."""
    app = compile_agent_graph(db)
    
    initial_state = {
        "raw_input": user_text,
        "user_id": user_id,
        "intent": None,
        "extracted_entities": None,
        "validation_errors": [],
        "matched_doctor_id": None,
        "matched_hospital_id": None,
        "product_ids": [],
        "interaction_id": None,
        "output_response": None,
        "extracted_json": None
    }
    
    final_state = app.invoke(initial_state)
    return final_state

def run_structured_workflow(form_data: Dict[str, Any], user_id: int, db: Session) -> Dict[str, Any]:
    """Runs structured inputs through a sub-graph verification/logging flow directly."""
    # Extracted data is already structured, but we use LangGraph to execute:
    # Validation -> Tool (log_interaction) -> Return results
    doctor_id = form_data["doctor_id"]
    
    # 1. Summarize details using LLM Tool 5
    raw_notes = form_data.get("notes") or "Standard checkup visit."
    summary_res = generate_visit_summary_tool(raw_notes)
    summary_text = summary_res.get("summary", raw_notes)
    sentiment = summary_res.get("sentiment", "neutral")
    
    # 2. Log interaction using Tool 1
    res = log_interaction_tool(
        db=db,
        user_id=user_id,
        doctor_id=doctor_id,
        interaction_type=form_data.get("interaction_type") or "in_person",
        duration_minutes=int(form_data.get("duration_minutes") or 15),
        interaction_date=form_data.get("interaction_date") or datetime.utcnow(),
        objectives=form_data.get("objectives"),
        notes=raw_notes,
        competitor_mentioned=form_data.get("competitor_mentioned"),
        objections=form_data.get("objections"),
        next_follow_up_date=form_data.get("next_follow_up_date"),
        next_action_notes=form_data.get("next_action_notes"),
        sentiment=sentiment,
        summary=summary_text,
        product_ids=form_data.get("products_discussed")
    )
    
    return res
