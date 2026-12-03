#!/usr/bin/env bash
# Runs on Render at every deploy.
set -o errexit
cd "$(dirname "$0")"
pip install --upgrade pip
pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
python manage.py seed_demo
