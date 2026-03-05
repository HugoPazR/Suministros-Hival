// ============================================================
// Página del Dashboard Principal
// Muestra tarjetas resumen y gráficas (total o filtradas por mes)
// ============================================================

"use client";

import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import StatCard from "@/components/StatCard";
import {
    GallonsBarChart,
    RevenueLineChart,
    PaymentMethodPieChart,
    ExpenseByCategoryChart,
    ExpensesVsRevenueChart,
    ExpenseSourceBarChart,
} from "@/components/DashboardCharts";
import {
    calculateTotalRevenue,
    calculateTotalCost,
    calculateProfit,
} from "@/services/businessLogic";

const MONTH_NAMES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export default function DashboardPage() {
    const { entries, sales, stock, expenses } = useData();

    // ── Vista: "total" o "mes" ───────────────────────────────────
    const [view, setView] = useState<"total" | "mes">("total");
    const now = new Date();
    const [selectedYear, setSelectedYear] = useState(now.getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1-12

    // ── Datos filtrados según la vista ───────────────────────────
    const filteredEntries = useMemo(() => {
        if (view === "total") return entries;
        const prefix = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
        return entries.filter((e) => e.date.startsWith(prefix));
    }, [view, entries, selectedYear, selectedMonth]);

    const filteredSales = useMemo(() => {
        if (view === "total") return sales;
        const prefix = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
        return sales.filter((s) => s.date.startsWith(prefix));
    }, [view, sales, selectedYear, selectedMonth]);

    const filteredExpenses = useMemo(() => {
        if (view === "total") return expenses;
        const prefix = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
        return expenses.filter((e) => e.date.startsWith(prefix));
    }, [view, expenses, selectedYear, selectedMonth]);

    // ── Métricas calculadas sobre los datos activos ──────────────
    const totalRevenue = calculateTotalRevenue(filteredSales);
    const totalCost = calculateTotalCost(filteredEntries);
    const profit = calculateProfit(filteredEntries, filteredSales);
    const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);

    const gallonsBought = filteredEntries.reduce((s, e) => s + e.gallons, 0);
    const gallonsSold = filteredSales.reduce((s, e) => s + e.gallons, 0);

    // ── Años disponibles en los datos ───────────────────────────
    const availableYears = useMemo(() => {
        const years = new Set<number>();
        [...entries, ...sales, ...expenses].forEach((item) => {
            const y = parseInt(item.date.slice(0, 4));
            if (!isNaN(y)) years.add(y);
        });
        if (years.size === 0) years.add(now.getFullYear());
        return Array.from(years).sort((a, b) => b - a);
    }, [entries, sales, expenses]);

    return (
        <div className="space-y-6">
            {/* Título */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Resumen general de la estación de servicio
                </p>
            </div>

            {/* Toggle vista + selector de mes */}
            <div className="flex flex-wrap items-center gap-3">
                {/* Tabs */}
                <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
                    <button
                        onClick={() => setView("total")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${view === "total"
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                            }`}
                    >
                        Total histórico
                    </button>
                    <button
                        onClick={() => setView("mes")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${view === "mes"
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                            }`}
                    >
                        Por mes
                    </button>
                </div>

                {/* Selector año + mes (solo en modo "mes") */}
                {view === "mes" && (
                    <div className="flex items-center gap-2 animate-fade-in">
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:border-primary-400 transition-colors"
                        >
                            {availableYears.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:border-primary-400 transition-colors"
                        >
                            {MONTH_NAMES.map((name, i) => (
                                <option key={i + 1} value={i + 1}>{name}</option>
                            ))}
                        </select>
                        <span className="text-xs text-gray-400 italic">
                            {filteredEntries.length} compras · {filteredSales.length} ventas
                        </span>
                    </div>
                )}
            </div>

            {/* Tarjetas Resumen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    title="Galones Comprados"
                    value={gallonsBought.toLocaleString()}
                    subtitle={view === "total" ? "Total acumulado" : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}
                    gradient="bg-gradient-to-br from-blue-500 to-blue-600"
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    }
                />
                <StatCard
                    title="Galones Vendidos"
                    value={gallonsSold.toLocaleString()}
                    subtitle={view === "total" ? "Total despachado" : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}
                    gradient="bg-gradient-to-br from-purple-500 to-purple-600"
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                        </svg>
                    }
                />
                <StatCard
                    title="Ingresos Totales"
                    value={`$${totalRevenue.toLocaleString()}`}
                    subtitle={`Costo: $${totalCost.toLocaleString()}`}
                    gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    }
                />
                <StatCard
                    title="Utilidad Estimada"
                    value={`$${profit.toLocaleString()}`}
                    subtitle="Ventas - Compras"
                    gradient={`bg-gradient-to-br ${profit >= 0 ? "from-amber-500 to-orange-500" : "from-red-500 to-red-600"}`}
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                    }
                />
                <StatCard
                    title="Total Gastos"
                    value={`$${totalExpenses.toLocaleString()}`}
                    subtitle={filteredExpenses.length === 1 ? "1 gasto" : `${filteredExpenses.length} gastos`}
                    gradient="bg-gradient-to-br from-red-500 to-rose-600"
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                    }
                />
            </div>

            {/* Banner cuando no hay datos en el mes seleccionado */}
            {view === "mes" && filteredEntries.length === 0 && filteredSales.length === 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 text-sm flex items-center gap-2">
                    <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    No hay datos para {MONTH_NAMES[selectedMonth - 1]} {selectedYear}.
                </div>
            )}

            {/* Gráficas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GallonsBarChart entries={filteredEntries} sales={filteredSales} />
                <RevenueLineChart sales={filteredSales} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <PaymentMethodPieChart sales={filteredSales} />
                {/* Resumen rápido */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">
                        Resumen Rápido
                        {view === "mes" && (
                            <span className="ml-2 text-sm font-normal text-gray-400">
                                — {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                            </span>
                        )}
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                            <span className="text-sm text-gray-600">Stock Actual</span>
                            <span className="font-bold text-gray-900">
                                {stock.currentStock.toLocaleString()} Galones
                            </span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                            <span className="text-sm text-gray-600">Total Compras</span>
                            <span className="font-bold text-gray-900">{filteredEntries.length}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                            <span className="text-sm text-gray-600">Total Ventas</span>
                            <span className="font-bold text-gray-900">{filteredSales.length}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                            <span className="text-sm text-gray-600">Ventas Pendientes</span>
                            <span className="font-bold text-amber-600">
                                {filteredSales.filter((s) => s.paymentStatus === "pendiente").length}
                            </span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50">
                            <span className="text-sm text-blue-700">Margen de Ganancia</span>
                            <span className="font-bold text-blue-700">
                                {totalRevenue > 0
                                    ? ((profit / totalRevenue) * 100).toFixed(1)
                                    : 0}
                                %
                            </span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-red-50">
                            <span className="text-sm text-red-700">Total Gastos</span>
                            <span className="font-bold text-red-700">${totalExpenses.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Gráficas de Gastos ─────────────────────────── */}
            {filteredExpenses.length > 0 && (
                <>
                    <div>
                        <h2 className="text-lg font-semibold text-gray-800 mb-1">Análisis de Gastos</h2>
                        <p className="text-sm text-gray-400">Desglose de los gastos registrados</p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <ExpenseByCategoryChart expenses={filteredExpenses} />
                        <ExpenseSourceBarChart expenses={filteredExpenses} />
                    </div>
                    <ExpensesVsRevenueChart sales={filteredSales} expenses={filteredExpenses} />
                </>
            )}
        </div>
    );
}
