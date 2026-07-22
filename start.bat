@echo off
echo Starting OpsBrain Backend...
cd backend
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
pip install -r requirements.txt -q
echo Backend starting on http://localhost:8000
start uvicorn app.main:app --reload --port 8000
cd ..\frontend
echo Installing frontend dependencies...
call npm install
echo Frontend starting on http://localhost:5173
start npm run dev
echo.
echo OpsBrain is starting!
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   API Docs: http://localhost:8000/docs
