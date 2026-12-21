// All communication with the Django backend lives here.
const DEFAULT_BASE = import.meta.env.DEV ? "http://127.0.0.1:8000" : "";
const BASE = (import.meta.env.VITE_API_URL ?? DEFAULT_BASE).replace(/\/$/, "");

const ACCESS = "access_token";
const REFRESH = "refresh_token";
const USERNAME = "username";

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  get username() { return localStorage.getItem(USERNAME); },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  setUsername(name) { localStorage.setItem(USERNAME, name); },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
    localStorage.removeItem(USERNAME);
  },
};

// Turns Django REST Framework error bodies into one readable sentence.
function readError(data, status) {
  if (!data) return `Something went wrong (status ${status}).`;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  const parts = Object.entries(data).map(([field, msgs]) => {
    const text = Array.isArray(msgs) ? msgs.join(" ") : String(msgs);
    return field === "non_field_errors" ? text : `${field}: ${text}`;
  });
  return parts.join(" ") || `Something went wrong (status ${status}).`;
}

async function refreshAccess() {
  if (!tokens.refresh) return false;
  try {
    const res = await fetch(`${BASE}/api/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });
    if (!res.ok) return false;
    tokens.set(await res.json());
    return true;
  } catch {
    return false;
  }
}

async function request(path, { method = "GET", body, auth = true } = {}, retried = false) {
  const headers = { "Content-Type": "application/json" };
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running.");
  }

  // Access token expired: get a new one with the refresh token and retry once.
  if (res.status === 401 && auth && !retried) {
    if (await refreshAccess()) return request(path, { method, body, auth }, true);
    tokens.clear();
    window.dispatchEvent(new Event("auth:logout"));
    throw new Error("Your session expired. Log in again.");
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(readError(data, res.status));
  return data;
}

export async function login(username, password) {
  const data = await request("/api/token/", { method: "POST", body: { username, password }, auth: false });
  tokens.set(data);
  tokens.setUsername(username);
}

export function register(username, password) {
  return request("/api/user/register/", { method: "POST", body: { username, password }, auth: false });
}

export const getNotes = () => request("/api/notes/");
export const createNote = (title, content, opts = {}) => {
  const { noteDate, tag, pinned } = typeof opts === "string" ? { noteDate: opts } : opts;
  return request("/api/notes/", {
    method: "POST",
    body: {
      title,
      content,
      ...(noteDate ? { note_date: noteDate } : {}),
      ...(tag !== undefined ? { tag } : {}),
      ...(pinned !== undefined ? { pinned } : {}),
    },
  });
};

export const updateNote = (id, fields) =>
  request(`/api/notes/${id}/`, { method: "PATCH", body: fields });

export const deleteNote = (id) => request(`/api/notes/delete/${id}/`, { method: "DELETE" });
