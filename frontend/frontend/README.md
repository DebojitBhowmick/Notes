# Notebook – frontend

React + Vite frontend for the Django notes API.

## Folder layout

```
your-project/
├── backend/     ← your Django project (manage.py lives here)
└── frontend/    ← this folder
```

## Run it

1. Start the backend:
   ```
   cd backend
   python manage.py runserver
   ```
2. Start the frontend (in a second terminal):
   ```
   cd frontend
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

If your Django server is not at `http://127.0.0.1:8000`, edit `.env`.

## What it does

| Screen | Backend endpoint |
|---|---|
| Register | `POST /api/user/register/` |
| Log in | `POST /api/token/` |
| Stay logged in | `POST /api/token/refresh/` (automatic on expired access token) |
| List notes | `GET /api/notes/` |
| Create note | `POST /api/notes/` |
| Delete note | `DELETE /api/notes/delete/<id>/` |

## Structure

- `src/api.js` – every request to the backend, plus token storage and automatic refresh
- `src/auth.jsx` – login / register / logout state
- `src/pages/` – Login, Register, Notes
- `src/components/` – AuthForm, Composer, NoteEntry
- `src/styles.css` – all styling (light and dark mode)
