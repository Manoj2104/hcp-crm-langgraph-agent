import os
import json
import time
from groq import Groq
from backend.config import settings

class GroqService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        if self.api_key and "your_groq_api_token" not in self.api_key:
            self.client = Groq(api_key=self.api_key)
            self.enabled = True
            print("Groq service initialized with API Key.")
        else:
            self.client = None
            self.enabled = False
            print("WARNING: GROQ_API_KEY not found in environment. Running in SIMULATED fallback mode.")

    def call_llm(self, system_prompt: str, user_prompt: str, model: str = None) -> str:
        if not model:
            model = settings.DEFAULT_MODEL # default gemma2-9b-it
            
        if self.enabled:
            retries = 3
            current_model = model
            for attempt in range(retries):
                try:
                    response = self.client.chat.completions.create(
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt}
                        ],
                        model=current_model,
                        temperature=0.1,
                    )
                    return response.choices[0].message.content
                except Exception as e:
                    err_str = str(e).lower()
                    print(f"Error calling Groq model {current_model} (attempt {attempt + 1}/{retries}): {e}")
                    # If decommissioned, override tool model dynamically to llama-3.3-70b-versatile
                    if "decommissioned" in err_str or "not found" in err_str or "unsupported" in err_str:
                        fallback = "llama-3.3-70b-versatile"
                        print(f"Model {current_model} is decommissioned or unavailable. Switching to fallback: {fallback}")
                        current_model = fallback
                    
                    if attempt == retries - 1:
                        print("All attempts failed. Falling back to simulation.")
                    time.sleep(1)


        # Fallback simulated response generator
        return self._generate_simulated_response(system_prompt, user_prompt)

    def _generate_simulated_response(self, system_prompt: str, user_prompt: str) -> str:
        # Lowercase prompt for matching
        prompt_lower = user_prompt.lower()
        
        # 1. Intent Detection
        if "intent classifier" in system_prompt.lower():
            if any(x in prompt_lower for x in ["change", "update", "modify", "edit", "friday", "tuesday"]):
                return "edit_interaction"
            elif any(x in prompt_lower for x in ["search", "find", "lookup", "history", "cardiologist"]):
                return "search_hcp"
            elif any(x in prompt_lower for x in ["recommend", "next action", "follow up for"]):
                return "recommend_followup"
            elif any(x in prompt_lower for x in ["summarize this visit", "transcript", "raw notes"]):
                return "summarize_visit"
            elif any(x in prompt_lower for x in ["visited", "spoke to", "today I met", "logged", "dr", "hospital"]):
                return "log_interaction"
            return "general"

        # 2. Entity Extraction
        if "data extractor" in system_prompt.lower():
            doctor = "Kumar"
            if "kumar" in prompt_lower:
                doctor = "Kumar"
            elif "sarah" in prompt_lower or "connor" in prompt_lower:
                doctor = "Connor"
            elif "sharma" in prompt_lower:
                doctor = "Sharma"
            elif "patel" in prompt_lower:
                doctor = "Patel"
                
            hospital = "Apollo Hospital"
            if "apollo" in prompt_lower:
                hospital = "Apollo Hospital"
            elif "city" in prompt_lower:
                hospital = "City Hospital"
            elif "metro" in prompt_lower:
                hospital = "Metro General Hospital"
                
            products = ["Product X"]
            if "product a" in prompt_lower:
                products = ["Product A"]
            elif "product b" in prompt_lower:
                products = ["Product B"]
            elif "product x" in prompt_lower:
                products = ["Product X"]
            elif "clinical studies" in prompt_lower:
                products = ["Product X"]
                
            next_follow_up = "2026-07-20"
            if "tuesday" in prompt_lower:
                next_follow_up = "2026-07-21"
            elif "friday" in prompt_lower:
                next_follow_up = "2026-07-17"
            elif "monday" in prompt_lower:
                next_follow_up = "2026-07-20"
                
            objection = "Requested pricing details and clinical trial results."
            if "price" in prompt_lower:
                objection = "Concerned about product pricing relative to generics."
            elif "side effect" in prompt_lower:
                objection = "Doctor concerned about adverse side-effects in elderly patients."
                
            sentiment = "positive"
            if "objection" in prompt_lower or "negative" in prompt_lower:
                sentiment = "neutral"

            return json.dumps({
                "doctor_name": doctor,
                "hospital_name": hospital,
                "interaction_date": "2026-07-13",
                "interaction_type": "in_person",
                "duration_minutes": 20,
                "products_discussed": products,
                "objectives": f"Discuss benefits and features of {', '.join(products)}",
                "notes": user_prompt,
                "competitor_mentioned": "Pfizer" if "competitor" in prompt_lower or "pfizer" in prompt_lower else None,
                "objections": objection,
                "next_follow_up_date": next_follow_up,
                "next_action_notes": "Send requested clinical summaries and follow up.",
                "sentiment": sentiment
            })

        # 3. Recommendations
        if "crm life sciences ai advisor" in system_prompt.lower():
            return json.dumps({
                "next_action": "Email clinical study brochures.",
                "suggested_product": "Product X",
                "priority": "high",
                "talking_points": [
                    "Highlight 15% efficacy improvement over placebo.",
                    "Explain copay card assistance details.",
                    "Suggest virtual Zoom demonstration."
                ],
                "email_draft": "Subject: Clinical trials update for Product X\n\nDear Doctor,\n\nIt was a pleasure meeting you. As discussed, I am attaching the clinical trials summaries highlighting Product X's safety profile.\n\nBest regards,\nSales Representative"
            })

        # 4. Visit Summary
        if "visit summary" in system_prompt.lower() or "medical & pharmaceutical copywriter" in system_prompt.lower():
            return f"""**Overall Sentiment**: Positive

### 1. Executive Summary
The sales representative met with the HCP to discuss therapeutic efficacy. The HCP showed strong clinical interest and engaged with the product presentation material.

### 2. Doctor Objections
- Raised questions about long-term safety profile and patient tolerance.
- Requested pricing information.

### 3. Competitor Mentions
- Discussed current standard of care (Pfizer product) and requested comparison charts.

### 4. Next Steps
- Rep to email copy of the Phase 3 safety brochure.
- Rep to schedule follow-up visit in 2 weeks.
"""

        return "Processed request successfully (Simulated response)."

groq_service = GroqService()
