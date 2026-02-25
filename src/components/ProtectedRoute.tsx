// ============================================================
// Componente de protección de rutas
// Redirige al login si el usuario no está autenticado
// ============================================================

"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ProtectedRoute({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) {
            router.push("/login");
        } else {
            setChecked(true);
        }
    }, [isAuthenticated, router]);

    // Mostrar loader mientras se verifica la autenticación
    if (!checked) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                    <p className="text-gray-500 text-sm">Verificando acceso...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
