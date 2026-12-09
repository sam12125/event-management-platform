import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => setOrg(res.data))
      .catch(() => setOrg(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (data) => {
    await api.post("/auth/login", data);
    const res = await api.get("/auth/me");
    setOrg(res.data);
  };

  const signup = async (data) => {
    await api.post("/auth/signup", data);
    const res = await api.get("/auth/me");
    setOrg(res.data);
  };

  const logout = async () => {
    await api.post("/auth/logout");
    setOrg(null);
  };

  return (
    <AuthContext.Provider value={{ org, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}