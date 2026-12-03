# ARMS: Alumni Relations and Mentorship Network Portal

Full Stack Capstone Project (DAT501), BCA V Semester, Chanakya University
Student: Keerthana R (USN 24UG00268) | Faculty guide: Prof. Deepak B

ARMS brings four departments (Alumni Chapters, Student Mentorship, Giving Desk and Events) into one portal for students and alumni.

## Technologies
- Frontend: React 18, Vite, React Router 6
- Backend: Django 5, Django REST Framework
- Database: PostgreSQL (SQLite works as a development fallback)

## Live site
Add the Render link here after deployment.

## Demo logins
| Role | Username | Password |
|---|---|---|
| Super Admin | admin | Admin@12345 |
| Mentorship manager | mgr_mentorship | Manager@12345 |
| Giving manager | mgr_giving | Manager@12345 |
| Events manager | mgr_events | Manager@12345 |
| Chapters manager | mgr_chapters | Manager@12345 |
| Alumnus | alumni_ravi | Member@12345 |
| Student | student_ananya | Member@12345 |

These accounts hold demonstration data only.

## Run locally
1. Backend: `cd backend`, create a virtual environment (`python -m venv venv`), activate it, `pip install -r requirements.txt`, copy your settings into `backend/.env`, then `python manage.py migrate`, `python manage.py seed_demo`, `python manage.py runserver`.
2. Frontend: `cd frontend`, `npm install`, `npm run dev`, then open http://localhost:5173.

## Main features
- Four roles enforced on the server: Super Admin, Department Manager, Student or Alumnus, Guest
- Mentorship requests with a status flow (Pending, Accepted, Completed)
- Contributions, events with live seat counts, and alumni chapters
- Privacy: consent at registration, download my data, erase my account
- Security: CSRF protection, ORM-only queries, hashed passwords, secrets in `.env`
