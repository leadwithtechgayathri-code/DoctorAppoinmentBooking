# Doctor Appointment System

A full-stack web app for a hospital's appointments, with separate portals for **admins**, **doctors** and **patients**, plus a public site where visitors can browse doctors and open slots.

- **Backend:** Node.js + Express 5, PostgreSQL (via `pg`), JWT login, bcrypt password hashing
- **Frontend:** Angular 19 + Tailwind CSS

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Get the code](#2-get-the-code)
3. [Set up the database](#3-set-up-the-database)
4. [Run the backend](#4-run-the-backend)
5. [Run the frontend](#5-run-the-frontend)
6. [Log in](#6-log-in)
7. [Everyday use](#7-everyday-use)
8. [Troubleshooting](#8-troubleshooting)
9. [Project structure](#9-project-structure)
10. [Features by role](#10-features-by-role)

---

## 1. Prerequisites

| Tool | Version | Check with |
|---|---|---|
| Node.js | 20.11+ or 22+ (18.19+ also works) | `node -v` |
| npm | comes with Node.js | `npm -v` |
| PostgreSQL | 14 or newer | `psql --version` |
| Git | any recent version | `git --version` |

You do **not** need to install the Angular CLI globally; the commands below use the project's own copy.

> **Ports used:** PostgreSQL `5432`, backend `3000`, frontend `4200`.
> The frontend expects the backend at `http://localhost:3000`, so keep the backend on port 3000.

## 2. Get the code

```bash
git clone https://github.com/leadwithtechgayathri-code/DoctorAppoinmentBooking.git
cd DoctorAppoinmentBooking
```

Install the packages for both halves of the app (each takes a minute or two):

```bash
cd Backend
npm install
cd ../Frontend
npm install
cd ..
```

## 3. Set up the database

### 3.1 Make sure PostgreSQL is running

On Windows, PostgreSQL usually runs as a service named like `postgresql-x64-17`. If it is stopped, start it from **Services**, or in an *administrator* PowerShell:

```powershell
Start-Service postgresql-x64-17
```

No administrator rights? See [Troubleshooting → Run PostgreSQL without admin rights](#run-postgresql-without-admin-rights).

### 3.2 Create the settings file

The backend reads its settings from `Backend/src/.env`. Copy the example and fill in your values:

```bash
cd Backend
cp src/.env.example src/.env        # Windows PowerShell: Copy-Item src/.env.example src/.env
```

Then edit `Backend/src/.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_database_password     # the password of your PostgreSQL user
DB_NAME=doctor_appointment
JWT_SECRET=replace_with_a_long_random_string
PORT=3000
```

`.env` is ignored by Git. Never commit it.

### 3.3 Create the tables and default accounts

From the `Backend` folder:

```bash
node setup_database.js
```

This creates the `doctor_appointment` database (if missing), loads the schema from `database_postgres.sql`, adds the homepage content, and creates three default accounts (see [Log in](#6-log-in)). It is safe to run again.

### 3.4 (Optional) Add sample data

```bash
node seed_sample_data.js
```

Adds 6 doctors, 6 patients, three weeks of time slots and about 220 appointments (past, today and upcoming), plus nine months of vitals and lab results and a prescription for each completed visit. The sample patients have histories matching their conditions, with some clear trends (for example Ravi's HbA1c rising), so every screen has something to show. Slots are created relative to **today**, so re-run it if you come back weeks later and want fresh upcoming slots. It is safe to run again: it replaces the sample appointments and keeps any you booked through the app.

## 4. Run the backend

From the `Backend` folder:

```bash
npm start
```

You should see:

```
🚀 Server is running on port 3000
✅ Connected to PostgreSQL database "doctor_appointment" at 127.0.0.1:5432!
```

Check it at <http://localhost:3000> — it should reply `{"message":"Doctor Appointment API is running!"}`.

Leave this terminal open while you use the app.

## 5. Run the frontend

In a **second** terminal, from the `Frontend` folder:

```bash
npm start
```

When it prints `Local: http://localhost:4200/`, open **<http://localhost:4200>** in your browser.

## 6. Log in

Go to <http://localhost:4200/login>.

| Role | Email | Password | Created by |
|---|---|---|---|
| Admin | `admin@example.com` | `admin123` | `setup_database.js` |
| Doctor | `doctor@example.com` | `doctor123` | `setup_database.js` |
| Patient | `patient@example.com` | `patient123` | `setup_database.js` |
| Doctors | `priya.raman@example.com`, `arjun.menon@example.com`, `lakshmi.n@example.com`, `karthik.s@example.com`, `meera.iyer@example.com` | `doctor123` | `seed_sample_data.js` |
| Patients | `anitha.k@example.com`, `ravi.shankar@example.com`, `divya.p@example.com`, `suresh.babu@example.com`, `kavya.m@example.com` | `patient123` | `seed_sample_data.js` |

> ⚠️ These are **demo passwords** for local use. Change them, and set a strong `JWT_SECRET`, before running the app anywhere real.

New patients can also sign up from the **Sign up** link on the login page. (Sign-up only creates patient accounts; admins add doctors.)

### Forgotten password

There is no email-based reset. An admin opens **Patient Management** or **Doctors Management**, clicks **Reset password** on the user's row, and gives the user the one-time temporary password that appears. The user is signed out everywhere, logs in with the temporary password, and must choose a new one before they can do anything else. Any logged-in user can also change their password at <http://localhost:4200/change-password>.

## 7. Everyday use

Each time you want to run the app:

1. Make sure PostgreSQL is running.
2. Terminal 1: `cd Backend` → `npm start`
3. Terminal 2: `cd Frontend` → `npm start`
4. Open <http://localhost:4200>

To stop, press `Ctrl+C` in each terminal.

**Tests** (backend, Jest):

```bash
cd Backend
npm test
```

The tests cover the admin routes and controller, the login/session middleware, medical documents and clinical records (vitals, lab results, prescriptions). They use a mocked database, so PostgreSQL doesn't need to be running.

## 8. Troubleshooting

### Backend says `ECONNREFUSED 127.0.0.1:5432`
PostgreSQL isn't running, or is on a different port. Start it (step 3.1) and check `DB_PORT` in `Backend/src/.env`. The backend retries every 5 seconds, so it connects by itself once the database is up.

### Backend says `password authentication failed`
`DB_USER` / `DB_PASSWORD` in `Backend/src/.env` don't match your PostgreSQL account.

### Login page shows "Database error"
The backend can't reach the database. Look at the backend terminal for the exact error.

### `EADDRINUSE: address already in use :::3000` (or `4200`)
Another copy is still running. Close the old terminal, or find and stop the process:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object OwningProcess
Stop-Process -Id <OwningProcess>
```

### Pages load but show no data / errors in the browser console
Make sure the backend is running on port **3000** and the frontend on **4200** — the backend only accepts requests from `http://localhost:4200`.

### No upcoming slots to book
Sample slots run from one week ago to two weeks ahead of the day you seeded. Run `node seed_sample_data.js` again, or have a doctor add slots on the **Schedule** page.

### Run PostgreSQL without admin rights
If you can't start the Windows service, you can run your own PostgreSQL instance under your user account, using the PostgreSQL that is already installed (adjust `17` to your version):

```powershell
$pg   = "C:\Program Files\PostgreSQL\17\bin"
$data = "$HOME\pgdata-doctor"

# One time: create the data folder (you'll be asked to choose a password)
& "$pg\initdb.exe" -D $data -U postgres -W -A scram-sha-256 -E UTF8

# Each time: start it on port 5434 so it doesn't clash with the service
& "$pg\pg_ctl.exe" -D $data -o "-p 5434" -l "$data\server.log" start
```

Then set `DB_PORT=5434` and the password you chose in `Backend/src/.env`, and run `node setup_database.js`. This instance does **not** start automatically after a reboot — run the `pg_ctl ... start` line again.

## 9. Project structure

```
DoctorAppoinmentBooking/
├── Backend/
│   ├── src/
│   │   ├── config/database.js     # PostgreSQL connection (mysql2-style query interface)
│   │   ├── controllers/           # admin, auth, content, doctor, patient logic
│   │   ├── middleware/            # auth.js (JWT), slotAccess.js (who may edit schedules)
│   │   ├── routes/                # /api/admin, /api/doctor, /api/patient, /api/public, /api/content
│   │   ├── utils/helpers.js
│   │   ├── server.js              # entry point (npm start)
│   │   └── .env.example           # copy to .env
│   ├── database_postgres.sql      # PostgreSQL schema + default content
│   ├── setup_database.js          # create DB, load schema, add default accounts
│   ├── seed_sample_data.js        # optional sample doctors/patients/appointments
│   └── __tests__/                 # Jest unit tests
├── Frontend/
│   ├── src/app/
│   │   ├── auth/                  # login, register
│   │   ├── core/                  # models, services, shared constants
│   │   ├── features/              # admin, doctor, patient, guest, home screens
│   │   ├── guards/                # route protection by login and role
│   │   └── shared/                # navbar, footer, modals, placeholder page
│   └── public/assets/             # images
└── Documentation/                 # API and project documentation (Word/PDF)
```


## 10. Features by role

**Admin** — dashboard with appointment statistics; manage doctors (add, edit, delete) and their schedules; view and manage patients; oversee all appointments and approve or reject reschedule requests; reports; edit homepage content (banners, specialties, contact info); view and end active login sessions (ending a session signs that user out immediately); reset a doctor's or patient's password.

**Doctor** — dashboard of upcoming appointments; approve, cancel, complete or mark no-show; **record a visit** (vitals, lab results and a prescription with the diagnosis) from the Appointments list; manage weekly time slots; search their own patients (those who have booked with them) and open the medical documents those patients uploaded (read-only); edit their profile.

**Patient** — complete a medical profile; find doctors by specialty, gender or language and book a slot; cancel or change appointment dates; view medical records (completed visits) and upload their own medical documents. See their prescriptions and their vitals and lab results (with high/low values flagged), and log home readings such as BP or sugar.

**Visitors (not logged in)** — browse the homepage, doctors and their open slots; sign up to book.

**Not built yet:** billing shows a "not available yet" page.

### Clinical records: vitals, lab results, prescriptions

| | Who records it | Who can see it |
|---|---|---|
| **Vitals** (BP, pulse, temperature, SpO₂, breathing rate, weight, height, blood sugar) | The treating doctor, or the patient for home readings (shown as "Self-reported") | The patient and doctors who have seen them |
| **Lab results** (19 tests: diabetes, lipids, kidney, electrolytes, liver, blood, thyroid, vitamins D and B12) | The treating doctor enters a whole report at once; patients can add values from their own reports | Same |
| **Prescriptions** (diagnosis, medicines with dose, how often, when, how long; advice; follow-up date) | Only the doctor of that appointment | Same |

- Doctors open **Appointments → Record visit** (the notes icon) to record everything for one visit; **Patient Search → View** shows a patient's history read-only.
- Patients see **Prescriptions** and **Vitals & Lab Results** in their menu.
- Lab tests come from a fixed list with one unit each, so values are always comparable. Values outside a general adult reference range are flagged as a guide, not a diagnosis.
- Only the person who recorded a reading can delete it. Prescriptions are never deleted: the prescribing doctor can cancel one (with a reason), and it stays in the history.
- Admins have no access to clinical records.

### Medical documents

Patients can upload their own records on **Medical Records → My documents**:

| | |
|---|---|
| **Types** | Lab report, scan / imaging report, prescription, discharge summary, vaccination record, other |
| **Details** | Title, date of the test or visit, source (hospital, lab or doctor), optional note |
| **Files** | PDF, JPG or PNG, up to 10 MB. The file's real content is checked, so a renamed program is rejected |
| **Consent** | The patient ticks a consent box before each upload |

Who can see them:

- **The patient:** view, download and delete their own documents, and see **who opened them** (every view and download is logged; the log is kept even after a document is deleted).
- **Doctors:** view and download documents of patients who have booked with them (from **Patient Search → View**). They can't upload or delete.
- **Admins:** no access.

Files are stored in the database (`medical_document` table) and are only served to a logged-in, allowed user, never through a public link.

### API overview

All endpoints are under `http://localhost:3000/api`. Log in with `POST /api/login` (`{ "email", "password" }`) and send the returned token as `Authorization: Bearer <token>`. Logging out, an admin ending the session, or a password reset makes the token stop working immediately.

| Area | Base path | Who can use it |
|---|---|---|
| Login / register / logout | `/api/login`, `/api/register`, `/api/logout` | anyone |
| Public doctor directory and slots | `/api/public/...` | anyone |
| Homepage content (read) | `/api/content/...` | anyone (editing: admin) |
| Patient portal | `/api/patient/...` | logged-in patients (own data only) |
| Doctor portal | `/api/doctor/...` | logged-in doctors (own schedule and own patients only) |
| Change own password | `/api/change-password` | any logged-in user |
| Medical documents | `/api/documents/...` | the patient (own) and their doctors (read-only); not admins |
| Vitals, lab results, prescriptions | `/api/clinical/...` | the patient (own) and their doctors; prescriptions written only by the appointment's doctor; not admins |
| Administration | `/api/admin/...` | admins |

The full API reference is in `Documentation/API_DOCUMENTATION.docx`.
