// ============================================================
// Layout protegido para las páginas internas (Dashboard)
// Incluye Sidebar, protección de rutas y spinner de carga Firestore
// ============================================================

"use client";

import Sidebar from "@/components/Sidebar";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useData } from "@/context/DataContext";

// Componente interno que usa useData (ya dentro del provider)
function DashboardContent({ children }: { children: React.ReactNode }) {
    const { stock, loading } = useData();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-primary-100 rounded-full" />
                        <div className="w-16 h-16 border-4 border-transparent border-t-primary-600 rounded-full animate-spin absolute inset-0" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <svg className="w-6 h-6 text-primary-500" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2C8 8 5 12 5 15a7 7 0 0014 0c0-3-7-13-7-13z" />
                            </svg>
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-gray-700 font-semibold text-sm">Cargando datos...</p>
                        <p className="text-gray-400 text-xs mt-1">Conectando con Suministros Hival</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-gray-50">
            <Sidebar />
            <main className="flex-1 lg:ml-0">
                {/* Header superior */}
                <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
                    <div className="lg:hidden w-10" />
                    <div className="flex items-center gap-4 ml-auto">
                        {/* Indicador de stock */}
                        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-50 border border-gray-200">
                            <div
                                className={`w-2.5 h-2.5 rounded-full ${stock.currentStock > 1000
                                        ? "bg-emerald-500"
                                        : stock.currentStock > 500
                                            ? "bg-amber-500"
                                            : "bg-red-500"
                                    } animate-pulse`}
                            />
                            <span className="text-sm font-medium text-gray-600">
                                Stock:{" "}
                                <span className="font-bold text-gray-900">
                                    {stock.currentStock.toLocaleString()}
                                </span>{" "}
                                gal
                            </span>
                        </div>

                        {/* Avatar admin */}
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-600 to-black flex items-center justify-center text-white text-sm font-bold">
                            A
                        </div>
                    </div>
                </header>

                {/* Contenido de la página */}
                <div className="p-6 animate-fade-in">{children}</div>
            </main>
        </div>
    );
}

// Layout principal — solo envuelve con ProtectedRoute
export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute>
            <DashboardContent>{children}</DashboardContent>
        </ProtectedRoute>
    );
}
