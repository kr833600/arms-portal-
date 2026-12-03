ARMS - Alumni Relations & Mentorship Network Portal
Keerthana R | 24UG00268 | BCA V Semester | DAT501 Full Stack Development
=====================================================================

WHAT IS INSIDE
  backend/   Django 5 + Django REST Framework (port 8000)
  frontend/  React 18 + Vite (port 5173)

ONE-TIME INSTALLS (skip what you already have)
  1. Python 3.12   https://www.python.org/downloads/   (tick "Add Python to PATH")
  2. Node.js LTS   https://nodejs.org/                 (this gives you npm)
  3. VS Code       https://code.visualstudio.com/
  PostgreSQL is OPTIONAL. The project runs on SQLite with nothing extra installed.

STEP 1 - OPEN THE PROJECT
  Extract the zip. In VS Code: File > Open Folder > choose the "arms-portal" folder.

STEP 2 - START THE BACKEND (Terminal 1)
  In VS Code press Ctrl + ` (backtick) to open a terminal, then run one line at a time:

      cd backend
      python -m venv venv
      venv\Scripts\activate
      pip install -r requirements.txt
      python manage.py makemigrations portal
      python manage.py migrate
      python manage.py seed_demo
      python manage.py runserver

  (On Mac/Linux use:  source venv/bin/activate  instead of venv\Scripts\activate)
  If PowerShell blocks activate, run once:  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  Leave this terminal running. You should see "Starting development server at http://127.0.0.1:8000/".

STEP 3 - START THE FRONTEND (Terminal 2)
  Click the "+" in the VS Code terminal panel to open a NEW terminal, then:

      cd frontend
      npm install
      npm run dev

  Open  http://localhost:5173  in Chrome.
  IMPORTANT: use "localhost", not "127.0.0.1", or login and CSRF will fail.

DEMO LOGINS (created by seed_demo)
  Super Admin          admin            Admin@12345
  Chapters manager     mgr_chapters     Manager@12345
  Mentorship manager   mgr_mentorship   Manager@12345
  Giving manager       mgr_giving       Manager@12345
  Events manager       mgr_events       Manager@12345
  Alumnus              alumni_ravi      Member@12345
  Alumnus              alumni_meera     Member@12345
  Student              student_ananya   Member@12345
  Student              student_karthik  Member@12345
  Django admin panel:  http://localhost:8000/admin  (log in as admin)

SWITCH TO POSTGRESQL (optional, for the report)
  1. Install PostgreSQL and create a database named arms_db in pgAdmin.
  2. Open backend/.env and set DB_ENGINE=postgres and your DB_PASSWORD.
  3. In the backend terminal:  python manage.py migrate  then  python manage.py seed_demo

RUNNING AGAIN LATER
  Terminal 1:  cd backend, venv\Scripts\activate, python manage.py runserver
  Terminal 2:  cd frontend, npm run dev

BEFORE YOU SUBMIT
  - Replace the placeholder DPO email (dpo@chanakya.example) in
    frontend/src/components/Footer.jsx with the real grievance contact.
  - Do NOT upload backend/.env anywhere (it is in .gitignore).
