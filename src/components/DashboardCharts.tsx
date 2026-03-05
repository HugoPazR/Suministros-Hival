// ============================================================
// Componentes de gráficas del Dashboard usando Recharts
// ============================================================

"use client";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    Legend,
} from "recharts";
import { ProductEntry, Sale, Expense, ExpenseCategory } from "@/types";

// Colores para las gráficas
const COLORS = ["#338bff", "#d946ef", "#f59e0b", "#10b981", "#ef4444"];

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
    combustible: "#f59e0b",
    mantenimiento: "#3b82f6",
    nomina: "#8b5cf6",
    servicios: "#10b981",
    transporte: "#06b6d4",
    oficina: "#f97316",
    impuestos: "#ef4444",
    otro: "#94a3b8",
};

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
    combustible: "Combustible",
    mantenimiento: "Mantenimiento",
    nomina: "Nómina",
    servicios: "Servicios",
    transporte: "Transporte",
    oficina: "Oficina",
    impuestos: "Impuestos",
    otro: "Otro",
};

const tooltipStyle = {
    backgroundColor: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
};


interface ChartProps {
    entries: ProductEntry[];
    sales: Sale[];
}

/** Gráfica de Barras: Galones comprados vs vendidos */
export function GallonsBarChart({ entries, sales }: ChartProps) {
    const totalBought = entries.reduce((sum, e) => sum + e.gallons, 0);
    const totalSold = sales.reduce((sum, s) => sum + s.gallons, 0);

    const data = [
        { name: "Comprados", galones: totalBought },
        { name: "Vendidos", galones: totalSold },
    ];

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Galones Comprados vs Vendidos
            </h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "#fff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "12px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                    />
                    <Bar dataKey="galones" radius={[8, 8, 0, 0]}>
                        {data.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index]} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Gráfica de Línea: Ingresos por ventas en el tiempo */
export function RevenueLineChart({ sales }: { sales: Sale[] }) {
    // Agrupar ventas por fecha
    const revenueByDate = sales.reduce(
        (acc: Record<string, number>, sale) => {
            acc[sale.date] = (acc[sale.date] || 0) + sale.total;
            return acc;
        },
        {}
    );

    const data = Object.entries(revenueByDate)
        .map(([date, total]) => ({
            fecha: date,
            ingresos: total,
        }))
        .sort((a, b) => a.fecha.localeCompare(b.fecha));

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Ingresos por Ventas
            </h3>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="fecha" tick={{ fill: "#64748b", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "#fff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "12px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                        formatter={(value) => [`$${Number(value).toFixed(2)}`, "Ingresos"]}
                    />
                    <Line
                        type="monotone"
                        dataKey="ingresos"
                        stroke="#338bff"
                        strokeWidth={3}
                        dot={{ fill: "#338bff", r: 5, strokeWidth: 2, stroke: "#fff" }}
                        activeDot={{ r: 7, fill: "#1a6af5" }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Gráfica Circular: Métodos de pago */
export function PaymentMethodPieChart({ sales }: { sales: Sale[] }) {
    const paymentCounts = sales.reduce(
        (acc: Record<string, number>, sale) => {
            const label =
                sale.paymentMethod === "efectivo"
                    ? "Efectivo"
                    : sale.paymentMethod === "transferencia"
                        ? "Transferencia"
                        : "Crédito";
            acc[label] = (acc[label] || 0) + 1;
            return acc;
        },
        {}
    );

    const data = Object.entries(paymentCounts).map(([name, value]) => ({
        name,
        value,
    }));

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Métodos de Pago
            </h3>
            <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {data.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "#fff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "12px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                    />
                    <Legend
                        wrapperStyle={{ fontSize: "12px", color: "#64748b" }}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// NUEVAS GRÁFICAS DE GASTOS
// ─────────────────────────────────────────────────────────────

/** Donut: Gastos por categoría */
export function ExpenseByCategoryChart({ expenses }: { expenses: Expense[] }) {
    const byCategory = expenses.reduce((acc: Record<string, number>, e) => {
        const label = CATEGORY_LABELS[e.category] ?? e.category;
        acc[label] = (acc[label] || 0) + e.amount;
        return acc;
    }, {});

    const data = Object.entries(byCategory)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

    const categoryColors = Object.entries(CATEGORY_COLORS).map(([, color]) => color);

    if (data.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center h-48">
                <p className="text-gray-400 text-sm">Sin gastos registrados</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Gastos por Categoría</h3>
            <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                    <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={95}
                        paddingAngle={4} dataKey="value">
                        {data.map((entry, index) => (
                            <Cell key={entry.name}
                                fill={categoryColors[index % categoryColors.length]} />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle}
                        formatter={(v) => [`$${Number(v).toLocaleString()}`, "Gasto"]} />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#64748b" }} />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Línea doble: Ingresos vs Gastos en el tiempo */
export function ExpensesVsRevenueChart({ sales, expenses }: { sales: Sale[]; expenses: Expense[] }) {
    // Agrupar por fecha
    const revenueByDate: Record<string, number> = {};
    sales.forEach((s) => { revenueByDate[s.date] = (revenueByDate[s.date] || 0) + s.total; });

    const expenseByDate: Record<string, number> = {};
    expenses.forEach((e) => { expenseByDate[e.date] = (expenseByDate[e.date] || 0) + e.amount; });

    const allDates = Array.from(new Set([...Object.keys(revenueByDate), ...Object.keys(expenseByDate)])).sort();

    const data = allDates.map((date) => ({
        fecha: date,
        ingresos: revenueByDate[date] ?? 0,
        gastos: expenseByDate[date] ?? 0,
    }));

    if (data.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center h-48">
                <p className="text-gray-400 text-sm">Sin datos para mostrar</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Ingresos vs Gastos</h3>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="fecha" tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }}
                        tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={tooltipStyle}
                        formatter={(v, name) => [`$${Number(v).toLocaleString()}`, name === "ingresos" ? "Ingresos" : "Gastos"]} />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#64748b" }} />
                    <Line type="monotone" dataKey="ingresos" stroke="#10b981" strokeWidth={2.5}
                        dot={{ fill: "#10b981", r: 4, stroke: "#fff", strokeWidth: 2 }}
                        activeDot={{ r: 6 }} name="ingresos" />
                    <Line type="monotone" dataKey="gastos" stroke="#ef4444" strokeWidth={2.5}
                        dot={{ fill: "#ef4444", r: 4, stroke: "#fff", strokeWidth: 2 }}
                        activeDot={{ r: 6 }} name="gastos" />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Barras agrupadas: Gasto por fuente (Ventas vs Personal) */
export function ExpenseSourceBarChart({ expenses }: { expenses: Expense[] }) {
    // Agrupar por mes + fuente
    const byMonth: Record<string, { venta: number; personal: number }> = {};
    expenses.forEach((e) => {
        const month = e.date.slice(0, 7); // YYYY-MM
        if (!byMonth[month]) byMonth[month] = { venta: 0, personal: 0 };
        if (e.source === "venta") byMonth[month].venta += e.amount;
        else byMonth[month].personal += e.amount;
    });

    const data = Object.entries(byMonth)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, vals]) => ({
            mes: month,
            "De Ventas": vals.venta,
            "Personal": vals.personal,
        }));

    if (data.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center h-48">
                <p className="text-gray-400 text-sm">Sin gastos registrados</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Gastos por Fuente (mensual)</h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="mes" tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }}
                        tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={tooltipStyle}
                        formatter={(v) => [`$${Number(v).toLocaleString()}`]} />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#64748b" }} />
                    <Bar dataKey="De Ventas" fill="#338bff" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Personal" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
