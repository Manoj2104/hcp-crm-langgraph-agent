import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import settings
from backend.database.connection import engine, Base, SessionLocal
from backend.database.models import User, Hospital, Doctor, Product, Interaction, Task, AuditLog
from backend.api import auth, doctors, interactions, ai, tasks
import bcrypt

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend service for AI-First CRM HCP Module",
    version="1.0.0"
)

# CORS Middleware configurations (essential for React frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify front-end origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(doctors.router)
app.include_router(interactions.router)
app.include_router(tasks.router)
app.include_router(ai.router)

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

# Seed database on startup
def seed_database():
    db = SessionLocal()
    try:
        # Check if database has already been seeded
        if db.query(User).count() > 0:
            print("Database already seeded. Skipping...")
            return

        print("Seeding database with default records...")

        # 1. Users
        users = [
            User(username="rep", email="rep@crm.com", hashed_password=get_password_hash("password123"), role="sales_rep", full_name="Robert Brown"),
            User(username="manager", email="manager@crm.com", hashed_password=get_password_hash("password123"), role="manager", full_name="Alice Smith"),
            User(username="admin", email="admin@crm.com", hashed_password=get_password_hash("password123"), role="admin", full_name="Super Admin"),
        ]
        db.add_all(users)
        db.commit()

        # 2. Hospitals
        hospitals = [
            Hospital(name="Apollo Hospital", address="123 Health Ave", city="New York", state="NY", phone="555-0199"),
            Hospital(name="Mayo Clinic", address="200 First St SW", city="Rochester", state="MN", phone="555-0244"),
            Hospital(name="City Medical Center", address="500 Chicago Pkwy", city="Chicago", state="IL", phone="555-0377")
        ]
        db.add_all(hospitals)
        db.commit()

        # 3. Products
        products = [
            Product(name="Product A", therapeutic_area="Cardiology", description="High-efficacy statin for heart health"),
            Product(name="Product B", therapeutic_area="Oncology", description="Targeted therapy for colorectal lung oncology"),
            Product(name="Product X", therapeutic_area="Neurology", description="Therapeutic migraine and neuropathic nerve block blocker")
        ]
        db.add_all(products)
        db.commit()

        # 4. Doctors
        h1 = db.query(Hospital).filter(Hospital.name == "Apollo Hospital").first()
        h2 = db.query(Hospital).filter(Hospital.name == "Mayo Clinic").first()
        h3 = db.query(Hospital).filter(Hospital.name == "City Medical Center").first()

        doctors = [
            Doctor(
                name="Sarah Connor",
                specialty="Cardiologist",
                hospital_id=h1.id,
                city="New York",
                state="NY",
                phone="212-555-0143",
                email="s.connor@apollo.com",
                products_interested="Product A, Product X",
                interaction_count=0
            ),
            Doctor(
                name="Rajesh Kumar",
                specialty="Neurologist",
                hospital_id=h2.id,
                city="Rochester",
                state="MN",
                phone="507-555-0211",
                email="r.kumar@mayo.edu",
                products_interested="Product X",
                interaction_count=0
            ),
            Doctor(
                name="Anita Patel",
                specialty="Oncologist",
                hospital_id=h3.id,
                city="Chicago",
                state="IL",
                phone="312-555-0322",
                email="a.patel@citymed.org",
                products_interested="Product B",
                interaction_count=0
            )
        ]
        db.add_all(doctors)
        db.commit()

        # Refresh instances to get IDs
        rep_user = db.query(User).filter(User.username == "rep").first()
        doc_connor = db.query(Doctor).filter(Doctor.name == "Sarah Connor").first()
        doc_kumar = db.query(Doctor).filter(Doctor.name == "Rajesh Kumar").first()
        prod_a = db.query(Product).filter(Product.name == "Product A").first()
        prod_x = db.query(Product).filter(Product.name == "Product X").first()

        # 5. Add a few historical interactions
        import datetime
        from backend.tools.interaction_tools import calculate_quality_score
        
        i1 = Interaction(
            doctor_id=doc_connor.id,
            user_id=rep_user.id,
            interaction_date=datetime.datetime.utcnow() - datetime.timedelta(days=4),
            interaction_type="in_person",
            duration_minutes=30,
            objectives="Introduce Product A clinical trials.",
            notes="Met Dr. Connor. Discussed Product A trials. She showed strong interest but raised questions about side effects in elderly patients. Suggested following up with specific study sheets.",
            competitor_mentioned="Pfizer Lipitor",
            objections="Side-effects in elderly cohort",
            next_follow_up_date=datetime.datetime.utcnow() + datetime.timedelta(days=3),
            next_action_notes="Send cardiology research booklet.",
            sentiment="positive",
            summary="Sales rep pitched Product A. HCP raised safety concerns for seniors, requested trial booklets. Efficacy was well received.",
            is_draft=False
        )
        i1.products.append(prod_a)
        i1.quality_score = calculate_quality_score(i1)
        
        i2 = Interaction(
            doctor_id=doc_kumar.id,
            user_id=rep_user.id,
            interaction_date=datetime.datetime.utcnow() - datetime.timedelta(days=2),
            interaction_type="virtual",
            duration_minutes=20,
            objectives="Overview neurologics pipeline.",
            notes="Conducted virtual presentation of Product X. Discussed nerve block advantages. Dr. Kumar requested pricing data.",
            competitor_mentioned=None,
            objections="High wholesale cost",
            next_follow_up_date=datetime.datetime.utcnow() + datetime.timedelta(days=5),
            next_action_notes="Provide co-pay details next call.",
            sentiment="neutral",
            summary="Virtual product briefing for Product X. HCP requested pricing schedule and co-pay options.",
            is_draft=False
        )
        i2.products.append(prod_x)
        i2.quality_score = calculate_quality_score(i2)

        db.add_all([i1, i2])
        db.commit()

        # Update Doctor stats
        doc_connor.last_visit = i1.interaction_date
        doc_connor.next_follow_up = i1.next_follow_up_date
        doc_connor.interaction_count = 1
        
        doc_kumar.last_visit = i2.interaction_date
        doc_kumar.next_follow_up = i2.next_follow_up_date
        doc_kumar.interaction_count = 1
        
        db.commit()

        # 6. Tasks
        t1 = Task(
            user_id=rep_user.id,
            doctor_id=doc_connor.id,
            title="Send Cardiology Efficacy Brochure",
            description="Send PDF containing elderly cohort clinical trial outcomes.",
            due_date=datetime.datetime.utcnow() + datetime.timedelta(days=2),
            priority="high",
            status="pending"
        )
        t2 = Task(
            user_id=rep_user.id,
            doctor_id=doc_kumar.id,
            title="Email Product X pricing & co-pay sheets",
            description="Provide wholesale pricing and patient co-pay card details.",
            due_date=datetime.datetime.utcnow() + datetime.timedelta(days=4),
            priority="medium",
            status="pending"
        )
        db.add_all([t1, t2])
        db.commit()

        print("Database seeded successfully.")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

@app.on_event("startup")
def on_startup():
    # Make sure tables exist
    print("Initializing Database tables...")
    Base.metadata.create_all(bind=engine)
    seed_database()

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs_url": "/docs"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
