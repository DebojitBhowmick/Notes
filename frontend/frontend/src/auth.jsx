import { createContext, useContext, useEffect, useState } from "react";
import * as api from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(() => (api.tokens.access ? api.tokens.username : null));

  useEffect(() => {
    const onLogout = () => setUsername(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const login = async (name, password) => {
    await api.login(name, password);
    setUsername(name);
  };

  const register = async (name, password) => {
    await api.register(name, password);
    await login(name, password); // sign in straight away
  };

  const logout = () => {
    api.tokens.clear();
    setUsername(null);
  };

  return (
    <AuthContext.Provider value={{ username, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
