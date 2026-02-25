// ============================================================
// Layout protegido para las páginas internas (Dashboard)
// Incluye Sidebar y protección de rutas
// ============================================================

"use client";

import Sidebar from "@/components/Sidebar";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useData } from "@/context/DataContext";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { stock } = useData();

    return (
        <ProtectedRoute>
            <div className="flex min-h-screen bg-gray-50">
                <Sidebar />
                <main className="flex-1 lg:ml-0">
                    {/* Header superior */}
                    <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
                        <div className="lg:hidden w-10" /> {/* Espacio para botón hamburguesa */}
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
        </ProtectedRoute>
    );
}
