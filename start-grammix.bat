@echo off
echo Starting GRAMMIX Backend (FastAPI on http://127.0.0.1:8000)...
start "GRAMMIX Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

echo Starting GRAMMIX Frontend (Next.js on http://localhost:3000)...
start "GRAMMIX Frontend" cmd /k "cd /d "%~dp0frontend" && npm run start -- -H 0.0.0.0 -p 3000"

timeout /t 3 /nobreak >nul
start "" http://localhost:3000
echo GRAMMIX launched! Open http://localhost:3000 in your browser.
