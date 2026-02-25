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
import { ProductEntry, Sale } from "@/types";

// Colores para las gráficas
const COLORS = ["#338bff", "#d946ef", "#f59e0b", "#10b981", "#ef4444"];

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
