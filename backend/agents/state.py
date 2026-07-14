from typing import TypedDict, List, Dict, Any, Optional

class AgentState(TypedDict):
    raw_input: str
    user_id: int
    intent: Optional[str]
    extracted_entities: Optional[Dict[str, Any]]
    validation_errors: List[str]
    matched_doctor_id: Optional[int]
    matched_hospital_id: Optional[int]
    product_ids: List[int]
    interaction_id: Optional[int]
    output_response: Optional[str]
    extracted_json: Optional[Dict[str, Any]]  # Auto-populate preview form in React
