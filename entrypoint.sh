#!/usr/bin/env sh
set -e
cd /app/backend
python manage.py migrate --noinput
python manage.py collectstatic --noinput
gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 2 &
nginx -g "daemon off;"
