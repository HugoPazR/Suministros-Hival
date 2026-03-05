"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Expense, ExpenseCategory, ExpenseSource, PaymentMethod } from "@/types";

/** Fecha actual en zona horaria Colombia */
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

const CATEGORIES: { value: ExpenseCategory; label: string; emoji: string }[] = [
    { value: "combustible", label: "Combustible", emoji: "⛽" },
    { value: "mantenimiento", label: "Mantenimiento", emoji: "🔧" },
    { value: "nomina", label: "Nómina", emoji: "👷" },
    { value: "servicios", label: "Servicios", emoji: "💡" },
    { value: "transporte", label: "Transporte", emoji: "🚚" },
    { value: "oficina", label: "Oficina", emoji: "🖨️" },
    { value: "impuestos", label: "Impuestos", emoji: "🏛️" },
    { value: "otro", label: "Otro", emoji: "📦" },
];

const SOURCES: { value: ExpenseSource; label: string; desc: string }[] = [
    { value: "venta", label: "Dinero de Ventas", desc: "Del flujo de caja de la estación" },
    { value: "capital_personal", label: "Capital Personal", desc: "Dinero personal del administrador" },
];

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
    { value: "efectivo", label: "Efectivo" },
    { value: "transferencia", label: "Transferencia" },
    { value: "credito", label: "Crédito / Cuota" },
];

function getCategoryInfo(cat: ExpenseCategory) {
    return CATEGORIES.find((c) => c.value === cat) ?? { label: cat, emoji: "📦" };
}

export default function GastosPage() {
    const router = useRouter();
    const { expenses, addExpense, editExpense, deleteExpense } = useData();
    const { isAdmin, userProfile } = useAuth();

    // Redirigir si no es admin
    if (!isAdmin) {
        router.replace("/dashboard");
        return null;
    }

    // ── Estado del formulario ──────────────────────────────────
    const [date, setDate] = useState(today);
    const [name, setName] = useState("");
    const [category, setCategory] = useState<ExpenseCategory>("otro");
    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [source, setSource] = useState<ExpenseSource>("venta");
    const [payMethod, setPayMethod] = useState<PaymentMethod>("efectivo");
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [formSuccess, setFormSuccess] = useState("");

    // ── Estado de filtros / búsqueda ───────────────────────────
    const [search, setSearch] = useState("");
    const [filterCat, setFilterCat] = useState<ExpenseCategory | "">("");
    const [filterSource, setFilterSource] = useState<ExpenseSource | "">("");

    // ── Estado de edición / eliminación ───────────────────────
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const deletingExpense = expenses.find((e) => e.id === deletingId);

    // ── Edición inline state ───────────────────────────────────
    const [eDate, setEDate] = useState("");
    const [eName, setEName] = useState("");
    const [eCat, setECat] = useState<ExpenseCategory>("otro");
    const [eDesc, setEDesc] = useState("");
    const [eAmount, setEAmount] = useState("");
    const [eSource, setESource] = useState<ExpenseSource>("venta");
    const [ePayMethod, setEPayMethod] = useState<PaymentMethod>("efectivo");
    const [eError, setEError] = useState("");

    // ── Validar y enviar formulario nuevo ─────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errs: Record<string, string> = {};
        if (!name.trim()) errs.name = "El nombre es requerido";
        if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0)
            errs.amount = "Ingresa un monto válido";
        if (!date) errs.date = "Selecciona la fecha";
        if (Object.keys(errs).length) { setFormErrors(errs); return; }

        await addExpense({
            date,
            name: name.trim(),
            category,
            description: description.trim(),
            amount: parseFloat(amount),
            source,
            paymentMethod: payMethod,
            registeredBy: userProfile?.name ?? "Admin",
            registeredByEmail: userProfile?.email ?? "",
        });

        setName(""); setAmount(""); setDescription(""); setDate(today);
        setCategory("otro"); setSource("venta"); setPayMethod("efectivo");
        setFormErrors({});
        setFormSuccess("Gasto registrado correctamente");
        setTimeout(() => setFormSuccess(""), 3000);
    };

    // ── Abrir modal edición ────────────────────────────────────
    const startEdit = (exp: Expense) => {
        setEditingExpense(exp);
        setEDate(exp.date); setEName(exp.name); setECat(exp.category);
        setEDesc(exp.description); setEAmount(String(exp.amount));
        setESource(exp.source); setEPayMethod(exp.paymentMethod);
        setEError("");
    };

    const handleEditSave = async () => {
        if (!editingExpense) return;
        if (!eName.trim() || !eAmount || isNaN(parseFloat(eAmount)) || parseFloat(eAmount) <= 0 || !eDate) {
            setEError("Completa todos los campos obligatorios correctamente"); return;
        }
        await editExpense(editingExpense.id, {
            date: eDate, name: eName.trim(), category: eCat,
            description: eDesc.trim(), amount: parseFloat(eAmount),
            source: eSource, paymentMethod: ePayMethod,
            registeredBy: editingExpense.registeredBy,
            registeredByEmail: editingExpense.registeredByEmail,
        });
        setEditingExpense(null);
    };

    // ── Filtrar lista ──────────────────────────────────────────
    const filtered = expenses.filter((e) => {
        const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
            e.description.toLowerCase().includes(search.toLowerCase()) ||
            e.registeredBy.toLowerCase().includes(search.toLowerCase());
        const matchCat = filterCat ? e.category === filterCat : true;
        const matchSource = filterSource ? e.source === filterSource : true;
        return matchSearch && matchCat && matchSource;
    }).sort((a, b) => b.date.localeCompare(a.date));

    // ── Totales ────────────────────────────────────────────────
    const totalGeneral = filtered.reduce((s, e) => s + e.amount, 0);
    const totalVenta = filtered.filter((e) => e.source === "venta").reduce((s, e) => s + e.amount, 0);
    const totalPersonal = filtered.filter((e) => e.source === "capital_personal").reduce((s, e) => s + e.amount, 0);

    return (
        <div className="space-y-6">
            {/* Título */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Gastos</h1>
                <p className="text-gray-500 text-sm mt-1">Registra y gestiona los gastos operativos de la estación</p>
            </div>

            {/* Tarjetas de resumen */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    { label: "Total Gastos", value: totalGeneral, color: "text-gray-900", bg: "bg-white" },
                    { label: "De Ventas", value: totalVenta, color: "text-primary-700", bg: "bg-primary-50" },
                    { label: "Personal", value: totalPersonal, color: "text-violet-700", bg: "bg-violet-50" },
                ].map((card) => (
                    <div key={card.label} className={`${card.bg} rounded-2xl p-4 shadow-sm border border-gray-100`}>
                        <p className="text-xs font-medium text-gray-500 mb-1">{card.label}</p>
                        <p className={`text-xl font-bold ${card.color}`}>${card.value.toLocaleString()}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* ── Formulario ──────────────────────────────── */}
                <div className="xl:col-span-1">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Nuevo Gasto
                        </h2>

                        {formSuccess && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                                ✓ {formSuccess}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Fecha */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                                <input type="date" value={date} max={today}
                                    onChange={(e) => { setDate(e.target.value); setFormErrors((p) => ({ ...p, date: "" })); }}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.date ? "border-red-300 bg-red-50" : "border-gray-200"} text-sm text-gray-900 focus:border-primary-400 transition-colors`} />
                                {formErrors.date && <p className="mt-1 text-xs text-red-500">{formErrors.date}</p>}
                            </div>

                            {/* Nombre */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Gasto</label>
                                <input type="text" value={name} placeholder="Ej: Pago de luz"
                                    onChange={(e) => { setName(e.target.value); setFormErrors((p) => ({ ...p, name: "" })); }}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.name ? "border-red-300 bg-red-50" : "border-gray-200"} text-sm text-gray-900 focus:border-primary-400 transition-colors`} />
                                {formErrors.name && <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>}
                            </div>

                            {/* Categoría */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {CATEGORIES.map((cat) => (
                                        <button key={cat.value} type="button"
                                            onClick={() => setCategory(cat.value)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all text-left flex items-center gap-1.5 ${category === cat.value ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            <span>{cat.emoji}</span> {cat.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Descripción */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción <span className="text-gray-400 font-normal">(opcional)</span></label>
                                <textarea value={description} rows={2} placeholder="Detalles adicionales..."
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors resize-none" />
                            </div>

                            {/* Monto */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Monto ($COP)</label>
                                <input type="number" step="1000" min="0" value={amount} placeholder="Ej: 50000"
                                    onChange={(e) => { setAmount(e.target.value); setFormErrors((p) => ({ ...p, amount: "" })); }}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.amount ? "border-red-300 bg-red-50" : "border-gray-200"} text-sm text-gray-900 focus:border-primary-400 transition-colors`} />
                                {formErrors.amount && <p className="mt-1 text-xs text-red-500">{formErrors.amount}</p>}
                            </div>

                            {/* Fuente */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">¿De dónde se pagó?</label>
                                <div className="space-y-2">
                                    {SOURCES.map((s) => (
                                        <button key={s.value} type="button"
                                            onClick={() => setSource(s.value)}
                                            className={`w-full py-2.5 px-3 rounded-xl text-left border transition-all ${source === s.value ? "bg-primary-50 border-primary-300" : "bg-white border-gray-200 hover:bg-gray-50"}`}>
                                            <p className={`text-sm font-medium ${source === s.value ? "text-primary-800" : "text-gray-700"}`}>{s.label}</p>
                                            <p className={`text-xs ${source === s.value ? "text-primary-600" : "text-gray-400"}`}>{s.desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Método de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Método de Pago</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {PAYMENT_METHODS.map((m) => (
                                        <button key={m.value} type="button"
                                            onClick={() => setPayMethod(m.value)}
                                            className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all ${payMethod === m.value ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            {m.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Usuario registrando */}
                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-500 flex items-center gap-2">
                                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                Registrado por: <span className="font-medium text-gray-700">{userProfile?.name ?? "Admin"}</span>
                            </div>

                            <button type="submit"
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-500/20 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300">
                                Registrar Gasto
                            </button>
                        </form>
                    </div>
                </div>

                {/* ── Historial ───────────────────────────────── */}
                <div className="xl:col-span-2 space-y-4">
                    {/* Filtros */}
                    <div className="bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input type="text" value={search} placeholder="Buscar por nombre, descripción o usuario..."
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors" />
                        </div>
                        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value as ExpenseCategory | "")}
                            className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 focus:border-primary-400 transition-colors">
                            <option value="">Todas las categorías</option>
                            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
                        </select>
                        <select value={filterSource} onChange={(e) => setFilterSource(e.target.value as ExpenseSource | "")}
                            className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 focus:border-primary-400 transition-colors">
                            <option value="">Todas las fuentes</option>
                            <option value="venta">💰 De Ventas</option>
                            <option value="capital_personal">👤 Personal</option>
                        </select>
                    </div>

                    {/* Tabla */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-gray-800">Historial de Gastos</h2>
                            <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">{filtered.length} registros</span>
                        </div>

                        {filtered.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                                <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <p className="text-sm font-medium">No hay gastos registrados</p>
                                <p className="text-xs mt-1">Usa el formulario para añadir el primer gasto</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-gray-50">
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Gasto</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Monto</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fuente</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Registrado por</th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filtered.map((exp) => {
                                            const cat = getCategoryInfo(exp.category);
                                            return (
                                                <tr key={exp.id} className="hover:bg-gray-50/50 transition-colors">
                                                    <td className="px-4 py-4 text-sm text-gray-600 whitespace-nowrap">{exp.date}</td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-base">{cat.emoji}</span>
                                                            <div>
                                                                <p className="text-sm font-medium text-gray-900">{exp.name}</p>
                                                                <p className="text-xs text-gray-400">{cat.label}{exp.description ? ` · ${exp.description}` : ""}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="text-sm font-semibold text-gray-900">${exp.amount.toLocaleString()}</span>
                                                        <p className="text-xs text-gray-400">{PAYMENT_METHODS.find(m => m.value === exp.paymentMethod)?.label}</p>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${exp.source === "venta" ? "bg-primary-50 text-primary-700 border border-primary-200" : "bg-violet-50 text-violet-700 border border-violet-200"}`}>
                                                            {exp.source === "venta" ? "💰 Ventas" : "👤 Personal"}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <p className="text-sm text-gray-700">{exp.registeredBy}</p>
                                                        <p className="text-xs text-gray-400">{exp.registeredByEmail}</p>
                                                    </td>
                                                    <td className="px-4 py-4 text-right">
                                                        <div className="flex justify-end gap-1">
                                                            <button onClick={() => startEdit(exp)}
                                                                className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-50 hover:text-blue-600 transition-colors" title="Editar">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                            <button onClick={() => setDeletingId(exp.id)}
                                                                className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors" title="Eliminar">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Modal Editar Gasto ────────────────────────────── */}
            {editingExpense && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">Editar Gasto</h3>
                            <button onClick={() => setEditingExpense(null)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                        {eError && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{eError}</div>}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                                <input type="date" value={eDate} max={today} onChange={(e) => setEDate(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                                <input type="text" value={eName} onChange={(e) => setEName(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {CATEGORIES.map((cat) => (
                                        <button key={cat.value} type="button" onClick={() => setECat(cat.value)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all text-left flex items-center gap-1.5 ${eCat === cat.value ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            <span>{cat.emoji}</span> {cat.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                                <textarea value={eDesc} rows={2} onChange={(e) => setEDesc(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors resize-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Monto ($COP)</label>
                                <input type="number" step="1000" value={eAmount} onChange={(e) => setEAmount(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">¿De dónde se pagó?</label>
                                <div className="space-y-2">
                                    {SOURCES.map((s) => (
                                        <button key={s.value} type="button" onClick={() => setESource(s.value)}
                                            className={`w-full py-2.5 px-3 rounded-xl text-left border transition-all ${eSource === s.value ? "bg-primary-50 border-primary-300" : "bg-white border-gray-200 hover:bg-gray-50"}`}>
                                            <p className={`text-sm font-medium ${eSource === s.value ? "text-primary-800" : "text-gray-700"}`}>{s.label}</p>
                                            <p className={`text-xs ${eSource === s.value ? "text-primary-600" : "text-gray-400"}`}>{s.desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Método de pago</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {PAYMENT_METHODS.map((m) => (
                                        <button key={m.value} type="button" onClick={() => setEPayMethod(m.value)}
                                            className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all ${ePayMethod === m.value ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            {m.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setEditingExpense(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors">
                                Cancelar
                            </button>
                            <button onClick={handleEditSave}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all">
                                Guardar Cambios
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Modal Confirmar Eliminación ───────────────────── */}
            {deletingId && deletingExpense && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">Eliminar Gasto</h3>
                                <p className="text-xs text-gray-500">{deletingExpense.name} — {deletingExpense.date}</p>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-5">
                            Esto eliminará permanentemente el gasto de <span className="font-semibold">${deletingExpense.amount.toLocaleString()}</span>. Esta acción no se puede deshacer.
                        </p>
                        <div className="flex gap-3">
                            <button onClick={() => setDeletingId(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors">
                                Cancelar
                            </button>
                            <button onClick={async () => { await deleteExpense(deletingId); setDeletingId(null); }}
                                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all">
                                Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
