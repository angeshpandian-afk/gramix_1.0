# GRAMMIX Architecture & Workflows

## System Architecture
```mermaid
flowchart TD
  U["Tamil Nadu Citizen / Student / Job Seeker / Farmer"] --> FE["Next.js + TypeScript + Tailwind + R3F 3D Hero"]
  FE --> API["FastAPI REST API & Auth (JWT + Argon2id)"]
  API --> EL["Rule-Based Eligibility & Weighted Scoring Engine"]
  API --> CR["Career Decision Tree (10th / 12th / College / Rubric)"]
  API --> JB["Job Matcher & Geospatial Filter"]
  API --> RAG["Personal AI Advisor RAG Pipeline (Local + OpenAI Responses API)"]
  EL --> DB["SQLAlchemy DB (SQLite Dev / PostgreSQL + PostGIS + pgvector Prod)"]
  CR --> DB
  JB --> DB
  RAG --> DB
  API --> ING["Authorized Public Portal Verification Workflow"]
```

## Admin Verification Workflow
`Draft` → `Extracted` → `Reviewed` → `Verified` → `Published`
