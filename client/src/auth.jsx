import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) return setReady(true);
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem("csv_token"))
      .finally(() => setReady(true));
  }, []);

  const signIn = ({ token, user }) => {
    localStorage.setItem("csv_token", token);
    setUser(user);
  };
  const signOut = () => {
    localStorage.removeItem("csv_token");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
