import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Snowfall from "./components/Snowfall.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Notes from "./pages/Notes.jsx";

function Protected({ children }) {
  const { username } = useAuth();
  return username ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { username } = useAuth();
  return username ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <>
      <Snowfall />
      <Routes>
        <Route path="/" element={<Protected><Notes /></Protected>} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
