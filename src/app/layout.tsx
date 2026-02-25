// ============================================================
// Layout raíz de la aplicación
// Envuelve toda la app con los proveedores de contexto
// ============================================================

import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";

export const metadata: Metadata = {
    title: "Suministros Hival - Panel Administrativo",
    description:
        "Sistema administrativo para estación de servicio de diesel - Suministros Hival",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="es">
            <body className="font-sans antialiased bg-gray-50 text-gray-900">
                <AuthProvider>
                    <DataProvider>{children}</DataProvider>
                </AuthProvider>
            </body>
        </html>
    );
}
