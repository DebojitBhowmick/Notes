# Notes

A simple full-stack notes app. Users can register, log in, create notes and delete them. Each user only sees their own notes.

- **Backend:** Django + Django REST Framework, JWT authentication (SimpleJWT), SQLite
- **Frontend:** React 18 + Vite + React Router

## Project structure

```
Notes/
├── backend/            # Django project (manage.py lives here)
│   ├── api/            # Notes + user registration app
│   └── backend/        # Project settings and root URLs
├── frontend/           # React + Vite app
│   └── src/
├── requirements.txt    # Python dependencies
└── README.md
```

## Prerequisites

- Python 3.12 or newer
- Node.js 18 or newer (with npm)
- Git

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

### 2. Backend

Create and activate a virtual environment from the project root:

```bash
# Windows (PowerShell)
python -m venv env
env\Scripts\Activate.ps1

# macOS / Linux
python3 -m venv env
source env/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `backend/.env` with the following:

```
DJANGO_SECRET_KEY=replace-me-with-a-long-random-string
DJANGO_DEBUG=True
```

Generate a secret key with:

```bash
python -c "from django.core.management.utils import get_random_secret_key as g; print(g())"
```

Set up the database and start the server:

```bash
cd backend
python manage.py migrate
python manage.py runserver
```

The API is now running at `http://127.0.0.1:8000`.

Optional: create an admin user to access `http://127.0.0.1:8000/admin/`:

```bash
python manage.py createsuperuser
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` pointing at the backend:

```
VITE_API_URL=http://127.0.0.1:8000
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Using the app

1. Open `http://localhost:5173` and click **Register** to create an account.
2. Log in with your username and password.
3. Write a title and content in the composer to add a note.
4. Delete a note using its delete button.
5. Log out when you're done. Access tokens expire after 30 minutes and are refreshed automatically for up to 1 day, after which you'll need to log in again.

## API reference

All endpoints except register and token require the header `Authorization: Bearer <access_token>`.

| Method | Endpoint                    | Auth | Description                          |
| ------ | --------------------------- | ---- | ------------------------------------ |
| POST   | `/api/user/register/`       | No   | Create a user (`username`, `password`) |
| POST   | `/api/token/`               | No   | Log in, returns `access` and `refresh` tokens |
| POST   | `/api/token/refresh/`       | No   | Get a new access token from `refresh` |
| GET    | `/api/notes/`               | Yes  | List your notes                      |
| POST   | `/api/notes/`               | Yes  | Create a note (`title`, `content`)   |
| DELETE | `/api/notes/delete/<id>/`   | Yes  | Delete one of your notes             |

Example:

```bash
# Log in
curl -X POST http://127.0.0.1:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "password": "secret123"}'

# Create a note
curl -X POST http://127.0.0.1:8000/api/notes/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Groceries", "content": "Milk, eggs, bread"}'
```

## Building for production

```bash
cd frontend
npm run build      # outputs to frontend/dist
```

Before deploying the backend, make sure you:

- Set `DJANGO_DEBUG=False`
- Set a strong `DJANGO_SECRET_KEY`
- Set `ALLOWED_HOSTS` to your domain
- Replace `CORS_ALLOW_ALL_ORIGINS = True` with `CORS_ALLOWED_ORIGINS = [...]` listing your frontend URL
- Use a production database and a production server (e.g. gunicorn) instead of `runserver`

## Troubleshooting

- **"Can't reach the server" in the browser:** make sure the backend is running on port 8000 and `VITE_API_URL` matches.
- **`ModuleNotFoundError`:** your virtual environment isn't activated, or dependencies aren't installed. Re-run the activate and `pip install` steps.
- **`KeyError: 'DJANGO_SECRET_KEY'`:** `backend/.env` is missing or doesn't contain the key.
- **Port already in use:** run `python manage.py runserver 8001` and update `VITE_API_URL` accordingly.
