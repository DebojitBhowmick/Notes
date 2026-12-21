import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Snowfall from "./components/Snowfall.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Notes from "./pages/Notes.jsx";

function getInitialTheme() {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function Protected({ children }) {
  const { username } = useAuth();
  return username ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { username } = useAuth();
  return username ? <Navigate to="/" replace /> : children;
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [snowEnabled, setSnowEnabled] = useState(() => localStorage.getItem("snow_enabled") !== "false");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("snow_enabled", String(snowEnabled));
  }, [snowEnabled]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  const toggleSnow = () => setSnowEnabled((s) => !s);

  return (
    <>
      <Snowfall enabled={snowEnabled} />
      <Routes>
        <Route
          path="/"
          element={
            <Protected>
              <Notes
                theme={theme}
                onToggleTheme={toggleTheme}
                snowEnabled={snowEnabled}
                onToggleSnow={toggleSnow}
              />
            </Protected>
          }
        />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
