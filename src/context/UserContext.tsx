"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    ReactNode,
} from "react";
import {
    collection,
    onSnapshot,
    query,
    orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { AppUser, UserRole, UserStatus } from "@/types";
import { createAppUser, updateAppUser } from "@/services/userService";

interface UserContextType {
    appUsers: AppUser[];
    usersLoading: boolean;
    createUser: (data: {
        name: string;
        email: string;
        password: string;
        role: UserRole;
        status: UserStatus;
        pin?: string;
    }) => Promise<{ success: boolean; error?: string }>;
    updateUser: (
        id: string,
        data: Partial<Pick<AppUser, "name" | "role" | "status" | "pin">>
    ) => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
    const [appUsers, setAppUsers] = useState<AppUser[]>([]);
    const [usersLoading, setUsersLoading] = useState(true);

    // Escucha en tiempo real la colección appUsers
    useEffect(() => {
        const unsubscribe = onSnapshot(
            query(collection(db, "appUsers"), orderBy("createdAt", "asc")),
            (snapshot) => {
                const data = snapshot.docs.map((d) => ({
                    id: d.id,
                    ...d.data(),
                })) as AppUser[];
                setAppUsers(data);
                setUsersLoading(false);
            },
            () => {
                setUsersLoading(false);
            }
        );
        return () => unsubscribe();
    }, []);

    const createUser = useCallback(
        async (data: {
            name: string;
            email: string;
            password: string;
            role: UserRole;
            status: UserStatus;
            pin?: string;
        }): Promise<{ success: boolean; error?: string }> => {
            try {
                await createAppUser(data);
                return { success: true };
            } catch (err: unknown) {
                const error = err as { code?: string };
                if (error.code === "auth/email-already-in-use") {
                    return { success: false, error: "El correo ya está en uso." };
                }
                return { success: false, error: "Error al crear el usuario." };
            }
        },
        []
    );

    const updateUser = useCallback(
        async (
            id: string,
            data: Partial<Pick<AppUser, "name" | "role" | "status" | "pin">>
        ): Promise<void> => {
            await updateAppUser(id, data);
        },
        []
    );

    return (
        <UserContext.Provider value={{ appUsers, usersLoading, createUser, updateUser }}>
            {children}
        </UserContext.Provider>
    );
}

/** Hook para acceder al contexto de usuarios */
export function useUsers(): UserContextType {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useUsers debe usarse dentro de un UserProvider");
    }
    return context;
}
