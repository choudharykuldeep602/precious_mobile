@echo off
cd /d "%~dp0"
if not exist .venv (
    python -m venv .venv
)
call .venv\Scripts\activate
python -m pip install -r requirements.txt
cd backend
python manage.py makemigrations shop
python manage.py migrate
python manage.py seed
start "" http://127.0.0.1:8000
python manage.py runserver
