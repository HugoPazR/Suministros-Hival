"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    ReactNode,
    useEffect,
} from "react";
import { AuthState } from "@/types";

/** Credenciales hardcodeadas del administrador */
const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "123456",
};

interface AuthContextType extends AuthState {
    login: (username: string, password: string) => boolean;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [authState, setAuthState] = useState<AuthState>({
        isAuthenticated: false,
        user: null,
    });

    // Verificar si ya hay una sesión guardada al cargar
    useEffect(() => {
        const saved = localStorage.getItem("auth");
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                setAuthState(parsed);
            } catch {
                localStorage.removeItem("auth");
            }
        }
    }, []);

    const login = useCallback((username: string, password: string): boolean => {
        if (
            username === ADMIN_CREDENTIALS.username &&
            password === ADMIN_CREDENTIALS.password
        ) {
            const newState: AuthState = { isAuthenticated: true, user: username };
            setAuthState(newState);
            localStorage.setItem("auth", JSON.stringify(newState));
            return true;
        }
        return false;
    }, []);

    const logout = useCallback(() => {
        setAuthState({ isAuthenticated: false, user: null });
        localStorage.removeItem("auth");
    }, []);

    return (
        <AuthContext.Provider value={{ ...authState, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

/** Hook para acceder al contexto de autenticación */
export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth debe usarse dentro de un AuthProvider");
    }
    return context;
}
