# AI-First Healthcare Professional (HCP) CRM Module

This is a complete, production-grade AI-First Customer Relationship Management (CRM) Healthcare Professional (HCP) Module, specifically focusing on the **Log Interaction Screen**. It satisfies all tech stack and design requirements: **React 19**, **Redux Toolkit**, **FastAPI**, **LangGraph**, and **Groq (gemma2-9b-it)**.

---

## Architecture Overview

```mermaid
graph TD
    User([Sales Rep / HCP Manager]) -->|React UI| FE[React 19 Web App]
    FE -->|Redux Toolkit| Store[Redux Global Store]
    FE -->|Axios REST / JSON| BE[FastAPI Python Backend]
    BE -->|JWT Auth Middleware| DB[(PostgreSQL DB)]
    BE -->|LangGraph Execution| LG{LangGraph Workflow}
    LG -->|Intent Classifier| GroqGroq[Groq API: gemma2-9b-it]
    LG -->|Entity Extractor| GroqGroq
    LG -->|Validation Check| DB
    LG -->|Execute Match Tool| Tools[LangGraph CRM Tools]
    Tools -->|Tool 1: Log Interaction| DB
    Tools -->|Tool 2: Edit Interaction| DB
    Tools -->|Tool 3: Search HCP| DB
    Tools -->|Tool 4: Recommendations| GroqLlama[Groq API: llama-3.3-70b-versatile]
    Tools -->|Tool 5: Summarize Visit| GroqGroq
```

---

## Folder Structure

```text
happy-volta/
├── docker-compose.yml       # Spin up PostgreSQL DB
├── README.md                # Documentation and diagrams
├── backend/
│   ├── main.py              # Main FastAPI application & DB seed
│   ├── config.py            # Configuration settings loader
│   ├── .env                 # Environment variables configuration
│   ├── requirements.txt     # Python requirements
│   ├── database/
│   │   ├── connection.py    # SQLAlchemy engine with SQLite fallback
│   │   └── models.py        # Database models (PG / SQLite)
│   ├── api/
│   │   ├── auth.py          # JWT authentication routes
│   │   ├── doctors.py       # Doctors (HCP) CRUD
│   │   ├── interactions.py  # Interactions structured/draft CRUD
│   │   ├── tasks.py         # Follow-up tasks CRUD
│   │   └── ai.py            # AI Chat and Analytics
│   ├── agents/
│   │   ├── state.py         # LangGraph Agent State
│   │   ├── graph.py         # LangGraph workflow compiler
│   │   └── prompts.py       # Groq system prompts
│   └── tools/
│       ├── interaction_tools.py    # Tools 1 (Log) and 2 (Edit)
│       ├── search_tools.py         # Tool 3 (Search HCP)
│       └── recommendation_tools.py # Tools 4 (Recs) and 5 (Summary)
└── frontend/
    ├── package.json         # Node configurations
    ├── tailwind.config.js   # Tailwind style layouts
    ├── postcss.config.js    # CSS compiler configurations
    ├── vite.config.js       # Vite proxy configuration
    ├── index.html           # Main mounting point with Inter Font
    └── src/
        ├── main.jsx         # App rendering mounting
        ├── App.jsx          # Route handlers (React Router 6)
        ├── index.css        # Tailwind styles & gradients
        ├── redux/
        │   ├── store.js     # Redux store configurations
        │   ├── authSlice.js # Handles login/logout sessions
        │   └── themeSlice.js# Dark / Light mode config
        ├── services/
        │   └── api.js       # Axios client with interceptors
        ├── components/
        │   ├── Sidebar.jsx  # CRM Navigation Panel
        │   ├── Topbar.jsx   # Top Breadcrumb & theme controls
        │   └── ProtectedRoute.jsx # Authentication guard
        └── pages/
            ├── Login.jsx    # Login / Access portal
            ├── Dashboard.jsx# Stats widgets, Recharts, AI suggest
            ├── HCPModule.jsx# HCP listings directory and CRUD
            ├── LogInteraction.jsx # Mode 1 Form vs Mode 2 AI Chat
            └── Tasks.jsx    # Reminders and action items
```

---

## Database ER Diagram

```mermaid
erDiagram
    users ||--o{ interactions : logs
    users ||--o{ tasks : assigns
    hospitals ||--o{ doctors : employs
    doctors ||--o{ interactions : receives
    doctors ||--o{ tasks : schedules
    interactions }|--o{ products : discusses
    
    users {
        int id PK
        string username
        string email
        string hashed_password
        string role
    }
    hospitals {
        int id PK
        string name
        string city
        string state
    }
    doctors {
        int id PK
        string name
        string specialty
        int hospital_id FK
        string city
        string state
        string phone
        string email
        int interaction_count
        string ai_notes
    }
    products {
        int id PK
        string name
        string therapeutic_area
    }
    interactions {
        int id PK
        int doctor_id FK
        int user_id FK
        datetime interaction_date
        string interaction_type
        int duration_minutes
        string objectives
        string notes
        string objections
        float quality_score
        string sentiment
        string summary
        boolean is_draft
    }
    tasks {
        int id PK
        int user_id FK
        int doctor_id FK
        string title
        string description
        datetime due_date
        string priority
        string status
    }
```

## Role of the LangGraph Agent in HCP Interactions

The LangGraph Agent acts as the cognitive control plane and process orchestrator of the HCP CRM, coordinating raw conversational inputs, database checks, and CRM actions. 

Key responsibilities of the agent include:
- **Stateful Execution**: Encapsulates the conversation details, extracted entity JSON, validation errors, and database primary keys in a unified state wrapper (`AgentState`), passing it cleanly through graph node transitions.
- **Intent Routing**: Analyzes the representative's text (e.g., *"Change follow up for Dr Kumar to next Tuesday"*) using Groq LLMs to classify user intent (`log_interaction`, `edit_interaction`, `search_hcp`, `recommend_followup`, `summarize_visit`) and routes execution dynamically.
- **Structural Entity Extraction**: Translates loose conversational notes into structured JSON configurations, identifying target HCPs, hospital locations, discussed therapeutic products, objections raised, and next actions.
- **Relational Integrity Validation**: Performs fuzzy database query lookups against `doctors`, `hospitals`, and `products` tables to match string mentions (e.g., *"Sarah Connor"*) to true primary key IDs before database insertions.
- **Automated Metrics Calculation**: Integrates LLM analysis with transactional code to compute sentiment classifications and CRM record quality scores (1 to 10 scale) to keep logs rigorous.

---

## 5 Specific LangGraph Tools Included


1. **Tool 1: Log Interaction**: Summarizes logs via Groq, parses entities, saves database record, increments doctor visit counts, and computes CRM engagement quality score.
2. **Tool 2: Edit Interaction**: Locates the latest interaction for a matched doctor and applies changes from conversation (e.g. "Change follow-up to Friday").
3. **Tool 3: Search HCP**: Searches doctor list by doctor, hospital, city, or specialty and returns visit history, discussed products, and tasks.
4. **Tool 4: Generate Follow-Up Recommendation**: Suggests next actions, suggested products, priority rating, talking points, and a ready-to-copy email draft using Groq `llama-3.3-70b-versatile`.
5. **Tool 5: Generate Visit Summary**: Translates raw conversational text or rough drafts into a medical visit CRM summary containing Objections, Competitors, Sentiment, and Next Steps.

---

## Quick Setup Instructions

### 1. Database Setup
Spin up a local PostgreSQL database using docker:
```bash
docker-compose up -d
```
*Note: If PostgreSQL is not running or credentials fail, the application is built to **automatically fall back to a local SQLite database (hcp_crm.db)** so it runs immediately.*

### 2. Backend Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create virtual environment and activate:
   ```bash
   python -m venv venv
   # Windows activation:
   venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environmental variables:
   - Copy `.env.example` to `.env`
   - Paste your `GROQ_API_KEY` to enable AI nodes. If no key is set, the application operates in **Intelligent Simulation Mode** allowing you to test full paths immediately.
5. Launch FastAPI server:
   ```bash
   python -m uvicorn main:app --reload
   ```
   *FastAPI Swagger documentation will be available at [http://localhost:8000/docs](http://localhost:8000/docs).*

### 3. Frontend Setup
1. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Launch React application:
   ```bash
   npm run dev
   ```
   *The client interface will load at [http://localhost:3000](http://localhost:3000).*

### 4. Default Login Credentials
- Username: `rep`
- Password: `password123`
- Role: `sales_rep`
