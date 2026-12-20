import { useEffect, useState } from "react";

import { AuthContext } from "./authContext";

import {
  loginUser,
  getCurrentUser,
  logoutUser
} from "../services/authService";

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {

    let active = true;

    async function restoreSession() {

      const token = sessionStorage.getItem(
        "warmconnect_token"
      );

      try {

        if (token) {

          const result = await getCurrentUser(token);

          if (active) {
            setUser(result.user);
          }

        }

      } catch {

        if (active) {

          sessionStorage.removeItem("warmconnect_token");

          setUser(null);

        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    restoreSession();

    return () => {
      active = false;
    };

  }, []);

  const login = async (credentials) => {

    const result = await loginUser(credentials);

    sessionStorage.setItem(
      "warmconnect_token",
      result.token
    );

    setUser(result.user);

    return result.user;

  };

  const logout = async () => {

    const token = sessionStorage.getItem(
      "warmconnect_token"
    );

    try {

      if (token) {
        await logoutUser(token);
      }

    } finally {

      sessionStorage.removeItem("warmconnect_token");

      setUser(null);

    }

  };

  return (

    <AuthContext.Provider
      value={{ user, loading, login, logout }}
    >

      {children}

    </AuthContext.Provider>

  );

}