#!/bin/sh
set -e

echo "Waiting for database and applying migrations..."
until python manage.py migrate --noinput; do
  echo "Database not ready yet, retrying in 2s..."
  sleep 2
done

echo "Loading seed data (idempotent)..."
python manage.py seed_meals

echo "Starting server..."
if [ "$DJANGO_ENV" = "production" ]; then
  exec gunicorn config.wsgi:application --bind 0.0.0.0:8000
else
  exec python manage.py runserver 0.0.0.0:8000
fi
