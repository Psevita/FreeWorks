# FreeWorks MVP (Django + Angular + Docker)

Panel de control web para freelancers: proyectos, entregables con archivos simulados, avance porcentual, comentarios de clientes, filtros, búsqueda y alertas de atraso.

## Ejecución local
- Backend: `cd backend && python -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt && python manage.py migrate && python manage.py runserver 8000`
- Frontend: `cd frontend && npm install && npx ng serve --proxy-config proxy.conf.json`

## Ejecución con Docker
docker build -t freeworks-mvp:latest .
docker run -d -p 8080:80 --name freeworks freeworks-mvp:latest

Listo para entrega de Cátedra / Solemne 2.
