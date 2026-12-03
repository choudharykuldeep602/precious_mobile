#!/usr/bin/env bash
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cd backend
python manage.py makemigrations shop
python manage.py migrate
python manage.py seed
python manage.py runserver
