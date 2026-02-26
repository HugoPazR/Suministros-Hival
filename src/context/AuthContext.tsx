"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    ReactNode,
    useEffect,
} from "react";
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

interface AuthState {
    isAuthenticated: boolean;
    user: string | null;
}

interface AuthContextType extends AuthState {
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [authState, setAuthState] = useState<AuthState>({
        isAuthenticated: false,
        user: null,
    });
    const [initialized, setInitialized] = useState(false);

    // Escucha los cambios de sesión de Firebase Auth
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser: User | null) => {
            if (firebaseUser) {
                setAuthState({
                    isAuthenticated: true,
                    user: firebaseUser.email,
                });
            } else {
                setAuthState({ isAuthenticated: false, user: null });
            }
            setInitialized(true);
        });
        return () => unsubscribe();
    }, []);

    const login = useCallback(async (email: string, password: string): Promise<boolean> => {
        try {
            await signInWithEmailAndPassword(auth, email, password);
            return true;
        } catch {
            return false;
        }
    }, []);

    const logout = useCallback(async (): Promise<void> => {
        await signOut(auth);
    }, []);

    // No renderiza hijos hasta saber el estado de autenticación
    if (!initialized) return null;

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
