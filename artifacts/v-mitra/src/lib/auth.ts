import { create } from "zustand";

interface AuthState {
  token: string | null;
  setToken: (token: string | null) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  token: localStorage.getItem("vmitra_token"),
  setToken: (token) => {
    if (token) {
      localStorage.setItem("vmitra_token", token);
    } else {
      localStorage.removeItem("vmitra_token");
    }
    set({ token });
  },
  logout: () => {
    localStorage.removeItem("vmitra_token");
    set({ token: null });
  },
}));
