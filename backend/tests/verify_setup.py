import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).resolve().parent.parent.parent))

from backend.database.connection import engine, SessionLocal, Base
from backend.database.models import User, Doctor, Product, Hospital, Interaction
from backend.agents.graph import run_unstructured_workflow, run_structured_workflow
import bcrypt

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def test_database_connection():
    print("Testing database connection...")
    try:
        # Ensure tables are created
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        # Seed test user if database is empty
        if db.query(User).count() == 0:
            test_user = User(username="rep", email="rep@crm.com", hashed_password=get_password_hash("password123"), role="sales_rep")
            db.add(test_user)
            # Add doctor
            test_doc = Doctor(name="Sarah Connor", specialty="Cardiologist", city="New York", state="NY")
            db.add(test_doc)
            # Add products
            prod = Product(name="Product X", therapeutic_area="Cardiology")
            db.add(prod)
            db.commit()
            
        users_count = db.query(User).count()
        print(f"Connection OK. Total users in DB: {users_count}")
        db.close()
        return True
    except Exception as e:
        print(f"Database connection error: {e}")
        return False


def test_langgraph_mock_run():
    print("\nTesting LangGraph workflow execution...")
    try:
        db = SessionLocal()
        rep_user = db.query(User).filter(User.username == "rep").first()
        if not rep_user:
            # Create user for test
            rep_user = User(username="test_rep", email="test@crm.com", hashed_password=get_password_hash("password123"))
            db.add(rep_user)
            db.commit()
            db.refresh(rep_user)

            
        doctor = db.query(Doctor).first()
        if not doctor:
            print("No doctor found. Creating a test doctor...")
            doctor = Doctor(name="Sarah Connor", specialty="Cardiologist", city="New York", state="NY")
            db.add(doctor)
            db.commit()
            db.refresh(doctor)

        # Unstructured flow test
        user_message = f"Today I visited Dr. {doctor.name} at Apollo Hospital. We discussed Product X and she requested clinical trials. Follow up next Tuesday."
        print(f"Input query: '{user_message}'")
        
        result = run_unstructured_workflow(user_message, rep_user.id, db)
        print("LangGraph result keys:", list(result.keys()))
        print("Detected Intent:", result.get("intent"))
        print("Extracted Entities:", result.get("extracted_entities"))
        print("Output Response:", result.get("output_response"))
        print("CRM Quality Score:", result.get("extracted_json", {}).get("quality_score"))
        
        db.close()
        return True
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"LangGraph execution test error: {e}")
        return False

if __name__ == "__main__":
    print("=== AI-FIRST CRM HCP MODULE INTEGRATION VERIFIER ===")
    
    db_success = test_database_connection()
    graph_success = test_langgraph_mock_run()
    
    print("\n==================================================")
    if db_success and graph_success:
        print("SUCCESS: All system verification tests passed! System is healthy.")
        sys.exit(0)
    else:
        print("FAILURE: Some components encountered integration issues.")
        sys.exit(1)
