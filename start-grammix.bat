@echo off
echo Starting GRAMMIX Backend (FastAPI on http://localhost:8000)...
start "GRAMMIX Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

echo Starting GRAMMIX Frontend (Next.js on http://localhost:3000)...
start "GRAMMIX Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo GRAMMIX is launching! Open http://localhost:3000 in your browser.
