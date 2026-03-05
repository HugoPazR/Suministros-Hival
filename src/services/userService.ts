// ============================================================
// Servicio de usuarios de la aplicación
// Crea usuarios usando una instancia secundaria de Firebase Auth
// para NO cerrar la sesión del admin actual.
// ============================================================

import {
    collection,
    doc,
    query,
    where,
    getDocs,
    setDoc,
    updateDoc,
    deleteField,
} from "firebase/firestore";
import {
    initializeApp,
    getApps,
    deleteApp,
} from "firebase/app";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signOut,
} from "firebase/auth";
import { db } from "@/lib/firebase";
import { AppUser, UserRole, UserStatus } from "@/types";

const COLLECTION = "appUsers";

/** Crear un nuevo usuario en Firebase Auth (instancia secundaria) + Firestore */
export async function createAppUser(data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    status: UserStatus;
    pin?: string;
}): Promise<void> {
    // Usar una app secundaria para no afectar la sesión del admin actual
    const secondaryAppName = `secondary-${Date.now()}`;
    const secondaryApp = initializeApp(
        {
            apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
            authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
            messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
            appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        },
        secondaryAppName
    );

    try {
        const secondaryAuth = getAuth(secondaryApp);
        const credential = await createUserWithEmailAndPassword(
            secondaryAuth,
            data.email,
            data.password
        );
        const uid = credential.user.uid;

        // Cerrar sesión en la instancia secundaria inmediatamente
        await signOut(secondaryAuth);

        // Guardar perfil en Firestore
        await setDoc(doc(db, COLLECTION, uid), {
            name: data.name,
            email: data.email,
            role: data.role,
            status: data.status,
            pin: data.pin ?? null,
            createdAt: new Date().toISOString(),
        });
    } finally {
        // Siempre limpiar la instancia secundaria
        const existing = getApps().find((a) => a.name === secondaryAppName);
        if (existing) await deleteApp(existing);
    }
}

/** Actualizar datos del perfil de usuario en Firestore */
export async function updateAppUser(
    id: string,
    data: Partial<Pick<AppUser, "name" | "role" | "status" | "pin">>
): Promise<void> {
    // Firestore no acepta `undefined`. Si pin es undefined o vacío,
    // usamos deleteField() para eliminarlo del documento.
    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.role !== undefined) update.role = data.role;
    if (data.status !== undefined) update.status = data.status;
    if ("pin" in data) {
        update.pin = data.pin && data.pin.length > 0 ? data.pin : deleteField();
    }
    await updateDoc(doc(db, COLLECTION, id), update);
}

/** Obtener el perfil de un usuario por email */
export async function getAppUserByEmail(
    email: string
): Promise<AppUser | null> {
    const q = query(collection(db, COLLECTION), where("email", "==", email));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const d = snapshot.docs[0];
    return { id: d.id, ...d.data() } as AppUser;
}

/** Crear perfil de admin bootstrap (para el primer admin existente en Auth) */
export async function bootstrapAdminUser(
    uid: string,
    email: string
): Promise<AppUser> {
    const newAdmin: Omit<AppUser, "id"> = {
        name: email.split("@")[0],
        email,
        role: "admin",
        status: "activo",
        createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, COLLECTION, uid), newAdmin);
    return { id: uid, ...newAdmin };
}
