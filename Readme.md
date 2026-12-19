# Notebook — Full-Stack Notes Application

A full-stack personal notes web application built with **Django REST Framework** and **React + Vite**, configured for single-project deployment on **Vercel** (using Vercel Services and Neon PostgreSQL). Users can register, log in with JWT authentication, create notes assigned to specific dates, filter notes through an interactive calendar or real-time search, browse and pin recent notes in a toggleable sidebar, and view a live clock over a theme-aware snowfall canvas.

---

## Key Features

- **User Authentication & Isolation:** Registration and login powered by **SimpleJWT** (`access` token: 30 min, `refresh` token: 1 day) with automatic silent token refresh on `401` responses. Every user only sees and manages their own notes.
- **Date-Targeted Notes (`note_date`):** Create notes for any calendar date via the composer's date picker (auto-syncs with the selected calendar day, falling back to `created_at` for legacy notes).
- **Interactive Month Calendar:** Visual monthly grid highlighting today's date, marking days containing notes with indicator dots, and filtering the notes feed by clicking any day.
- **Toggleable History Sidebar (`Recents`):** Collapsible left-hand sidebar (`☰` header toggle + `Recents` drawer) listing notes newest-first with `localStorage`-persisted note pinning and smooth click-to-scroll.
- **Real-Time Clock:** Live date and second-by-second time display in the top bar.
- **Instant Search:** Client-side filtering across note titles and bodies combined with date filtering.
- **Theme-Aware Snowfall Overlay:** Full-viewport `<canvas>` animation (`pointer-events: none`) that adapts flake contrast to light/dark `prefers-color-scheme` and disables automatically when `prefers-reduced-motion: reduce` is enabled.
- **Zero-Friction Vercel Deployment:** Unified `vercel.json` routing, WhiteNoise static asset serving, automatic Postgres URL detection (`DATABASE_URL`, `POSTGRES_URL`, or prefixed Vercel Storage variables), and cold-start auto-migrations in `wsgi.py`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite 5, React Router DOM 6, HTML5 Canvas, CSS Custom Properties |
| **Backend** | Python 3.12+, Django 6.1.4, Django REST Framework 3.18.3, `djangorestframework-simplejwt` 5.5.1 |
| **Middleware & Config** | `django-cors-headers`, `whitenoise`, `dj-database-url`, `python-dotenv` |
| **Database** | SQLite (local development) / PostgreSQL via Neon & `psycopg2-binary` (production) |
| **Hosting** | Vercel Services (`frontend` static build + `backend` Python WSGI Function) |

---

## System Architecture

### High-Level Deployment & Request Flow

```mermaid
flowchart LR
  User["Browser Client (React 18 + Vite SPA)"]
  Edge["Vercel Edge Router (vercel.json)"]
  FE["Frontend Service (frontend/frontend/dist)"]
  BE["Backend Service (Python WSGI: backend/wsgi.py)"]
  DB[("Database (SQLite Local / Neon PostgreSQL Prod)")]

  User -->|"HTTPS Requests"| Edge
  Edge -->|"/* (SPA fallback -> index.html)"| FE
  Edge -->|"/api/* & /admin/*"| BE
  FE -->|"Same-origin fetch /api/*"| Edge
  BE -->|"Django ORM + dj-database-url"| DB
```

### Request & Authentication Lifecycle

1. **Public App Shell:** Unmatched routes (`/*`) are served by the `frontend` service with an SPA rewrite to `/index.html` so React Router handles `/`, `/login`, and `/register`.
2. **Authentication:**
   - `POST /api/user/register/` creates a `User` via `CreateUserView` (`AllowAny`), after which `AuthProvider` signs the user in immediately.
   - `POST /api/token/` issues JWT `access` and `refresh` tokens, stored in `localStorage` by `api.js`.
3. **Authenticated API Calls:**
   - Requests to `/api/notes/` and `/api/notes/delete/<id>/` attach `Authorization: Bearer <access_token>`.
   - On an expired access token (`401`), `api.js` transparently calls `POST /api/token/refresh/`, updates `localStorage`, and retries the failed request once; if refresh fails, it dispatches `auth:logout`.
4. **WSGI Cold-Start Guard (`backend/backend/wsgi.py`):**
   - On Vercel (`VERCEL` env var set), the first request checks for a configured Postgres URL (`get_database_url()`). If missing, it returns HTTP `503` JSON (`Database is not configured...`) rather than failing silently on read-only storage.
   - If Postgres is configured and Django's `MigrationExecutor` detects pending migrations, `wsgi.py` applies `migrate` automatically under a thread lock before forwarding requests to Django.

### Data Model

```mermaid
erDiagram
  USER ||--o{ NOTE : authors
  USER {
    int id PK
    string username
    string password
  }
  NOTE {
    int id PK
    string title "max 100 chars"
    text content
    date note_date "nullable custom date"
    datetime created_at "auto_now_add"
    int author_id FK
  }
```

---

## Project Structure & File Reference

```text
Notes/
├── .gitignore
├── Readme.md
├── requirements.txt
├── vercel.json
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── api/
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── tests.py
│   │   ├── urls.py
│   │   ├── views.py
│   │   └── migrations/
│   │       ├── 0001_initial.py
│   │       └── 0002_note_note_date.py
│   └── backend/
│       ├── asgi.py
│       ├── settings.py
│       ├── urls.py
│       └── wsgi.py
└── frontend/
    └── frontend/
        ├── index.html
        ├── package.json
        ├── vite.config.js
        └── src/
            ├── App.jsx
            ├── api.js
            ├── auth.jsx
            ├── main.jsx
            ├── styles.css
            ├── components/
            │   ├── AuthForm.jsx
            │   ├── Calender.jsx
            │   ├── Clock.jsx
            │   ├── Composer.jsx
            │   ├── NoteEntry.jsx
            │   ├── Sidebar.jsx
            │   └── Snowfall.jsx
            └── pages/
                ├── Login.jsx
                ├── Notes.jsx
                └── Register.jsx
```

### Root & Deployment Files

| File | Purpose |
| --- | --- |
| `vercel.json` | Defines Vercel Services (`frontend` and `backend`), SPA fallback rewrite to `/index.html`, and top-level ingress rules for `/api/*`, `/admin/*`, and `/*`. |
| `requirements.txt` | Root Python dependency lock list for local setup. |
| `.gitignore` | Excludes virtualenvs, `db.sqlite3`, `staticfiles/`, `.env`, `node_modules/`, and `dist/`. |

### Backend Files (`backend/`)

| File | Purpose |
| --- | --- |
| `backend/requirements.txt` | Python dependencies installed by Vercel during the backend service build. |
| `backend/manage.py` | Django CLI entry point (`migrate`, `makemigrations`, `runserver`, `check`). |
| `backend/backend/settings.py` | Core Django config: `SECRET_KEY` (with build-safe random fallback), `DEBUG`, `ALLOWED_HOSTS`, JWT lifetimes, WhiteNoise middleware + `STATIC_ROOT`, `get_database_url()` + `dj_database_url`, and production HTTPS/CORS/CSRF rules. |
| `backend/backend/urls.py` | Root URL router (`/admin/`, `/api/user/register/`, `/api/token/`, `/api/token/refresh/`, `/api-auth/`, and `/api/`). |
| `backend/backend/wsgi.py` | Production WSGI entry point with Vercel cold-start database verification and automatic migration runner (`MigrationExecutor`). |
| `backend/backend/asgi.py` | ASGI application entry point. |
| `backend/api/models.py` | `Note` model (`title`, `content`, `note_date`, `created_at`, `author`). |
| `backend/api/serializers.py` | `UserSerializer` (hashes passwords via `create_user`) and `NoteSerializer` (`author` read-only). |
| `backend/api/views.py` | `CreateUserView` (`AllowAny`), `NoteListCreate` and `NoteDelete` (scoped to `request.user`). |
| `backend/api/urls.py` | API sub-routes for `notes/` and `notes/delete/<int:pk>/`. |
| `backend/api/migrations/` | Database schema migrations (`0001_initial.py`, `0002_note_note_date.py`). |

### Frontend Files (`frontend/frontend/`)

| File | Purpose |
| --- | --- |
| `frontend/frontend/package.json` | React 18, React Router 6, Vite 5 dependencies and `dev`/`build`/`preview` scripts. |
| `frontend/frontend/vite.config.js` | Vite configuration with React plugin and default dev port (`5173`). |
| `frontend/frontend/index.html` | HTML shell loading Google Fonts (`Bricolage Grotesque`, `Source Serif 4`). |
| `frontend/frontend/src/main.jsx` | Mounts `BrowserRouter`, `AuthProvider`, `App`, and global `styles.css`. |
| `frontend/frontend/src/App.jsx` | Renders global `<Snowfall />` overlay and `Protected` / `GuestOnly` routes (`/`, `/login`, `/register`). |
| `frontend/frontend/src/auth.jsx` | React context managing `username`, `login`, `register`, `logout`, and `auth:logout` expiry events. |
| `frontend/frontend/src/api.js` | HTTP client wrapping `fetch`, JWT token storage, automatic refresh-and-retry, and DRF error formatting (`BASE` defaults to `http://127.0.0.1:8000` in dev and same-origin `""` in production builds). |
| `frontend/frontend/src/styles.css` | Light/dark theme tokens, layout, composer, search, calendar, sidebar, clock, and snowfall overlay styles. |
| `frontend/frontend/src/pages/Notes.jsx` | Main dashboard combining header (`☰` toggle, `<Clock />`, logout), `<Sidebar />`, `<Composer />`, `<Calender />`, search, and `<NoteEntry />` list. |
| `frontend/frontend/src/pages/Login.jsx` | Login route wrapping `<AuthForm />`. |
| `frontend/frontend/src/pages/Register.jsx` | Registration route wrapping `<AuthForm />`. |
| `frontend/frontend/src/components/AuthForm.jsx` | Shared username/password form used by Login and Register pages. |
| `frontend/frontend/src/components/Composer.jsx` | Note creation form with title, body, and `<input type="date">` synced to the selected calendar day. |
| `frontend/frontend/src/components/Calender.jsx` | Monthly calendar grid, date-key helpers (`toDateKey`, `noteDateKey`), note indicators, and date filter controls. |
| `frontend/frontend/src/components/Sidebar.jsx` | Toggleable `Recents` history panel with `localStorage` pinning and click-to-scroll selection. |
| `frontend/frontend/src/components/Clock.jsx` | Live date and second-ticking real-time clock. |
| `frontend/frontend/src/components/NoteEntry.jsx` | Individual note card displaying `note_date` (or `created_at`), timestamp, content, and two-step delete confirmation. |
| `frontend/frontend/src/components/Snowfall.jsx` | Full-viewport `<canvas>` snowfall effect respecting `prefers-reduced-motion` and light/dark contrast. |

---

## API Reference

All endpoints except registration and token routes require `Authorization: Bearer <access_token>`.

| Method | Endpoint | Auth | Request Body | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/user/register/` | No | `{ "username", "password" }` | Register a new user account. |
| `POST` | `/api/token/` | No | `{ "username", "password" }` | Obtain `access` and `refresh` JWT tokens. |
| `POST` | `/api/token/refresh/` | No | `{ "refresh" }` | Exchange a refresh token for a new access token. |
| `GET` | `/api/notes/` | Yes | — | List all notes owned by the authenticated user. |
| `POST` | `/api/notes/` | Yes | `{ "title", "content", "note_date"? }` | Create a note (`note_date` optional `YYYY-MM-DD`). |
| `DELETE` | `/api/notes/delete/<id>/` | Yes | — | Delete a note owned by the authenticated user (`204`). |

---

## Environment Variables

### Backend (`backend/.env` locally, or Vercel Project Settings)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DJANGO_SECRET_KEY` | Yes (prod) | Ephemeral key (build fallback) | Cryptographic key used by Django and SimpleJWT. Must be set in production so JWT tokens remain valid across instances. |
| `DJANGO_DEBUG` | No | `False` | Set to `True` locally for debug mode and permissive local CORS. |
| `DATABASE_URL` | Yes (prod) | Local `backend/db.sqlite3` | PostgreSQL connection string (also checks `POSTGRES_URL` and any `*_DATABASE_URL` / `*_POSTGRES_URL` Vercel Storage var). |
| `DJANGO_ALLOWED_HOSTS` | No | `.vercel.app,127.0.0.1,localhost` | Comma-separated hostnames Django accepts. |
| `CORS_ALLOWED_ORIGINS` | No | `""` | Comma-separated allowed origins when `DJANGO_DEBUG=False` (not needed under same-origin Vercel Services). |
| `CSRF_TRUSTED_ORIGINS` | No | `https://*.vercel.app` | Comma-separated trusted HTTPS origins for `/admin/`. |

### Frontend (`frontend/frontend/.env` locally)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://127.0.0.1:8000` (dev) / `""` (prod) | Backend base URL. Omit in production when using Vercel Services so requests use same-origin `/api/...`. |

---

## Local Development Setup

### Prerequisites
- Python 3.12+
- Node.js 18+ (with `npm`)
- Git

### 1. Clone and set up the Backend
```powershell
git clone https://github.com/DebojitBhowmick/Notes.git
cd Notes

# Create and activate a virtual environment
python -m venv env
.\env\Scripts\Activate.ps1   # macOS/Linux: source env/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

Create `backend/.env`:
```env
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=True
```

Run migrations and start the Django server:
```powershell
cd backend
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

### 2. Set up and run the Frontend
In a second terminal:
```powershell
cd frontend\frontend
npm install
```

Create `frontend/frontend/.env`:
```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the Vite dev server:
```powershell
npm run dev
```

Open `http://localhost:5173` (or the port printed by Vite) in your browser.

---

## Deploying to Vercel

This repository is preconfigured for **Vercel Services** (single-project deployment combining the React frontend and Django backend):

1. **Import the Repository** in Vercel (**Add New → Project**). Vercel reads `vercel.json` automatically.
2. **Attach Neon Postgres:** Open **Storage** (or **Marketplace**) in the Vercel project and connect **Neon** (Serverless Postgres). This injects `DATABASE_URL` automatically.
3. **Set Environment Variables** (for **Production** and **Preview**):
   - `DJANGO_SECRET_KEY` = a strong random secret string
   - `DJANGO_DEBUG` = `False`
4. **Deploy:** Trigger a deployment (or push to `main`). On the first request to `/api/*`, `backend/backend/wsgi.py` automatically runs any pending Django migrations against Neon Postgres.
