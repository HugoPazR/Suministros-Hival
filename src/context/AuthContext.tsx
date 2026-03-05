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
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { AppUser } from "@/types";
import { bootstrapAdminUser } from "@/services/userService";

interface AuthState {
    isAuthenticated: boolean;
    user: string | null;
    userProfile: AppUser | null;
    isAdmin: boolean;
}

interface AuthContextType extends AuthState {
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [authState, setAuthState] = useState<AuthState>({
        isAuthenticated: false,
        user: null,
        userProfile: null,
        isAdmin: false,
    });
    const [initialized, setInitialized] = useState(false);
    const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

    /** Cargar el perfil del usuario desde Firestore por UID */
    const loadProfile = useCallback(async (fbUser: User): Promise<AppUser | null> => {
        try {
            const snap = await getDoc(doc(db, "appUsers", fbUser.uid));
            if (snap.exists()) {
                return { id: snap.id, ...snap.data() } as AppUser;
            }
            // Bootstrap: primer admin existente en Auth sin perfil en Firestore
            const bootstrapped = await bootstrapAdminUser(fbUser.uid, fbUser.email ?? "");
            return bootstrapped;
        } catch {
            return null;
        }
    }, []);

    /** Recargar el perfil (útil después de cambios de rol/estado) */
    const refreshProfile = useCallback(async () => {
        if (!firebaseUser) return;
        const profile = await loadProfile(firebaseUser);
        setAuthState((prev) => ({
            ...prev,
            userProfile: profile,
            isAdmin: profile?.role === "admin",
        }));
    }, [firebaseUser, loadProfile]);

    // Escucha los cambios de sesión de Firebase Auth
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (fbUser: User | null) => {
            if (fbUser) {
                setFirebaseUser(fbUser);
                const profile = await loadProfile(fbUser);

                // Si el usuario está suspendido o inactivo, cerrar sesión
                if (profile && (profile.status === "suspendido" || profile.status === "inactivo")) {
                    await signOut(auth);
                    setAuthState({ isAuthenticated: false, user: null, userProfile: null, isAdmin: false });
                    setInitialized(true);
                    return;
                }

                setAuthState({
                    isAuthenticated: true,
                    user: fbUser.email,
                    userProfile: profile,
                    isAdmin: profile?.role === "admin",
                });
            } else {
                setFirebaseUser(null);
                setAuthState({ isAuthenticated: false, user: null, userProfile: null, isAdmin: false });
            }
            setInitialized(true);
        });
        return () => unsubscribe();
    }, [loadProfile]);

    const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const credential = await signInWithEmailAndPassword(auth, email, password);
            const profile = await loadProfile(credential.user);

            if (profile && (profile.status === "suspendido" || profile.status === "inactivo")) {
                await signOut(auth);
                const msg =
                    profile.status === "suspendido"
                        ? "Tu cuenta ha sido suspendida. Contacta al administrador."
                        : "Tu cuenta está inactiva. Contacta al administrador.";
                return { success: false, error: msg };
            }
            return { success: true };
        } catch {
            return { success: false, error: "Correo o contraseña incorrectos." };
        }
    }, [loadProfile]);

    const logout = useCallback(async (): Promise<void> => {
        await signOut(auth);
    }, []);

    // No renderiza hijos hasta saber el estado de autenticación
    if (!initialized) return null;

    return (
        <AuthContext.Provider value={{ ...authState, login, logout, refreshProfile }}>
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
