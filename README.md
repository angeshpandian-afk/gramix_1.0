# GRAMMIX — Tamil Nadu AI Citizen, Education, Career & Welfare Platform

GRAMMIX is an accessible, multilingual web application built for citizens, students, job seekers, and farmers in **Tamil Nadu, India**.

## Core Modules
1. **Government Schemes & Scholarships (`/schemes`)**: Tamil Nadu State (TNSSP) and Central Government (NSP) schemes with a deterministic rule-based eligibility engine, configurable weighted scoring, explainability, and official portal links.
2. **Career Guidance (`/career`)**: 10th Standard group selector (decision tree + weighted scoring), 12th Standard course recommender, College student skill & domain analyzer, and 8-criterion project rubric evaluation.
3. **Job Seeker (`/jobs`)**: Tamil Nadu city search (Chennai, Coimbatore, Madurai, Tiruchirappalli, etc.), skill-gap matching, Haversine/PostGIS-compatible distance estimation, job saving, application tracking, and resume/interview assistant.
4. **Personal AI Advisor (`/advisor`)**: Grounded RAG advisor over verified GRAMMIX records with masked profile context, 6-language support (`ta`, `en`, `te`, `kn`, `hi`, `ml`), optional OpenAI Responses API integration (`OPENAI_API_KEY`), and official source links.
5. **Agriculture & Farmer Welfare (`/agriculture`)**: Green-themed farmer benefit hub with document-aware recommendations (`Ullavar Attai`, `Farmer Card`, `Agricultural Land Proof`).
6. **Admin Verification Dashboard (`/admin`)**: Workflow `Draft -> Extracted -> Reviewed -> Verified -> Published`, audit logs, and authorized source checks.
7. **3D Animated Hero (`frontend/src/components/Grammix3DHero.tsx`)**: Lazy-loaded React Three Fiber + Three.js scene with reduced-motion and WebGL fallback.

## Quick Start (Local Development)

### 1. Backend (FastAPI)
```bash
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Frontend (Next.js)
```bash
cd frontend
npm run dev
```
Open: `http://localhost:3000`

### 3. Sample Demo Accounts (for local testing only)
- **Sample Student**: `demo_student` / `Grammix@123`
- **Sample Farmer**: `demo_farmer` / `Grammix@123`
- **Sample Admin**: `admin` / `Admin@123`

> **Important:** Sample job listings and demo accounts are clearly labeled as sample data. Official scheme links direct to TNSSP (`https://ssp.tn.gov.in/`), NSP (`https://scholarships.gov.in/`), TN e-Sevai (`https://www.tnesevai.tn.gov.in/`), and TN Agrisnet (`https://www.tnagrisnet.tn.gov.in/`).
