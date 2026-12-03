import { createContext, useContext, useState } from "react";
import { api, setToken } from "../lib/api";
import { deriveKey } from "../lib/crypto";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cryptoKey, setCryptoKey] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [pinTestDismissed, setPinTestDismissed] = useState(false);

  async function login(email, password) {
    const data = await api("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(data.token);
    setAdmin(null);
    setPinTestDismissed(false);
    setCryptoKey(await deriveKey(password, data.user.encryptionSalt));
    setUser(data.user);
    return data.user;
  }

  async function adminLogin(email, password) {
    const data = await api("/admin/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(data.token);
    setUser(null);
    setCryptoKey(null);
    setAdmin(data.admin);
    return data.admin;
  }

  async function signup(email, password, pin) {
    await api("/auth/signup", { method: "POST", body: { email, password, pin } });
  }

  function markPinTested() {
    setUser((u) => (u ? { ...u, pinTested: true } : u));
  }

  function dismissPinTest() {
    setPinTestDismissed(true);
  }

  function logout() {
    setToken(null);
    setUser(null);
    setAdmin(null);
    setCryptoKey(null);
    setPinTestDismissed(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        cryptoKey,
        pinTestDismissed,
        login,
        adminLogin,
        signup,
        logout,
        markPinTested,
        dismissPinTest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
