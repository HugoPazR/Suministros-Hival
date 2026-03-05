"use client";

import { useState, FormEvent } from "react";
import { useData } from "@/context/DataContext";
import { PaymentMethod, PaymentType } from "@/types";

/** Fecha actual en zona horaria Colombia (America/Bogota, UTC-5) */
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
const TRUCK_PLATE_REGEX = /^[A-Z]{3}-\d{3}$/;

function formatPlate(raw: string): string {
    const clean = raw.replace(/-/g, "");
    const letters = clean.slice(0, 3).replace(/[^A-Za-z]/g, "").toUpperCase();
    const digits = clean.slice(3).replace(/\D/g, "").slice(0, 3);
    if (letters.length < 3) return letters;
    return letters + "-" + digits;
}

export default function ComprasPage() {
    const { entries, addEntry, updateEntryPayment, stock } = useData();
    const [date, setDate] = useState(today);
    const [gallons, setGallons] = useState("");
    const [pricePerGallon, setPricePerGallon] = useState("");
    const [truckPlate, setTruckPlate] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
    const [paymentType, setPaymentType] = useState<PaymentType>("total");
    const [amountPaid, setAmountPaid] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [success, setSuccess] = useState("");

    // Modal de abono
    const [abonoEntryId, setAbonoEntryId] = useState<string | null>(null);
    const [abonoAmount, setAbonoAmount] = useState("");
    const [abonoError, setAbonoError] = useState("");
    const abonoEntry = entries.find((e) => e.id === abonoEntryId);

    const handleAbonoConfirm = async () => {
        const amount = parseFloat(abonoAmount);
        if (!abonoAmount || isNaN(amount) || amount <= 0) {
            setAbonoError("Ingrese un monto válido");
            return;
        }
        if (abonoEntry && amount > abonoEntry.pendingBalance) {
            setAbonoError(`El abono no puede superar el saldo pendiente ($${abonoEntry.pendingBalance.toLocaleString()})`);
            return;
        }
        await updateEntryPayment(abonoEntryId!, amount);
        setAbonoEntryId(null);
        setAbonoAmount("");
        setAbonoError("");
    };

    // Cálculo automático del total
    const calculatedTotal =
        gallons && pricePerGallon
            ? (parseFloat(gallons) * parseFloat(pricePerGallon)).toFixed(2)
            : "0.00";

    const pendingBalance =
        paymentType === "parcial" && amountPaid
            ? (parseFloat(calculatedTotal) - parseFloat(amountPaid)).toFixed(2)
            : "0.00";

    // Obtener label del método de pago
    const getPaymentMethodLabel = (method: PaymentMethod) => {
        switch (method) {
            case "efectivo": return "Efectivo";
            case "transferencia": return "Transferencia";
            case "credito": return "Crédito";
        }
    };

    /** Validar formulario */
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!date) newErrors.date = "La fecha es requerida";
        else if (date > today) newErrors.date = "La fecha no puede ser futura";
        if (!gallons || parseFloat(gallons) <= 0)
            newErrors.gallons = "Ingrese una cantidad válida de galones";
        if (!pricePerGallon || parseFloat(pricePerGallon) <= 0)
            newErrors.pricePerGallon = "Ingrese un precio válido";
        const plate = truckPlate.trim().toUpperCase();
        if (!plate) {
            newErrors.truckPlate = "La placa de la mula es requerida";
        } else if (!TRUCK_PLATE_REGEX.test(plate)) {
            newErrors.truckPlate = "Formato inválido. Ej: MULA-001";
        }
        if (paymentType === "parcial") {
            if (!amountPaid || parseFloat(amountPaid) <= 0)
                newErrors.amountPaid = "Ingrese el monto pagado";
            else if (parseFloat(amountPaid) >= parseFloat(calculatedTotal))
                newErrors.amountPaid = "El monto pagado debe ser menor al total para pago parcial";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    /** Manejar envío */
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        await addEntry({
            date,
            gallons: parseFloat(gallons),
            pricePerGallon: parseFloat(pricePerGallon),
            truckPlate: truckPlate.trim().toUpperCase(),
            paymentMethod,
            paymentType,
            amountPaid:
                paymentType === "total"
                    ? parseFloat(calculatedTotal)
                    : parseFloat(amountPaid),
        });

        // Limpiar formulario
        setGallons("");
        setPricePerGallon("");
        setTruckPlate("");
        setAmountPaid("");
        setPaymentType("total");
        setErrors({});
        setSuccess("Compra registrada exitosamente");
        setTimeout(() => setSuccess(""), 3000);
    };

    return (
        <div className="space-y-6">
            {/* Título */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Compras</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Registra las compras de diesel para la estación
                </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Formulario */}
                <div className="xl:col-span-1">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Nueva Compra
                        </h2>

                        {success && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm animate-fade-in">
                                ✓ {success}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Fecha */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    max={today}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.date ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                />
                                {errors.date && <p className="mt-1 text-xs text-red-500">{errors.date}</p>}
                            </div>

                            {/* Galones */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad de Galones</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={gallons}
                                    onChange={(e) => setGallons(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.gallons ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: 1000"
                                />
                                {errors.gallons && <p className="mt-1 text-xs text-red-500">{errors.gallons}</p>}
                            </div>

                            {/* Precio por galón */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Precio por Galón ($COP)</label>
                                <input
                                    type="number"
                                    step="1000"
                                    value={pricePerGallon}
                                    onChange={(e) => setPricePerGallon(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.pricePerGallon ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: 6000"
                                />
                                {errors.pricePerGallon && <p className="mt-1 text-xs text-red-500">{errors.pricePerGallon}</p>}
                            </div>

                            {/* Placa de la mula */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Placa de la Mula</label>
                                <input
                                    type="text"
                                    value={truckPlate}
                                    onChange={(e) => setTruckPlate(formatPlate(e.target.value))}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.truckPlate ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors uppercase`}
                                    placeholder="Ej: MUL-001"
                                    maxLength={7}
                                />
                                {errors.truckPlate ? (
                                    <p className="mt-1 text-xs text-red-500">{errors.truckPlate}</p>
                                ) : (
                                    <p className="mt-1 text-xs text-gray-400">Formato: ABC-123 (el guión se agrega automáticamente)</p>
                                )}
                            </div>

                            {/* Método de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Método de Pago</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["efectivo", "transferencia", "credito"] as PaymentMethod[]).map((method) => (
                                        <button
                                            key={method}
                                            type="button"
                                            onClick={() => setPaymentMethod(method)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-200 ${paymentMethod === method
                                                ? "bg-primary-50 border-primary-300 text-primary-700"
                                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                                }`}
                                        >
                                            {getPaymentMethodLabel(method)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Tipo de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Pago</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(["total", "parcial"] as PaymentType[]).map((type) => (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() => setPaymentType(type)}
                                            className={`py-2 px-3 rounded-xl text-sm font-medium border transition-all duration-200 ${paymentType === type
                                                ? "bg-primary-50 border-primary-300 text-primary-700"
                                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                                }`}
                                        >
                                            {type === "total" ? "Total" : "Parcial"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Monto pagado (solo si es parcial) */}
                            {paymentType === "parcial" && (
                                <div className="animate-fade-in">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Monto Pagado ($COP)</label>
                                    <input
                                        type="number"
                                        step="1000"
                                        value={amountPaid}
                                        onChange={(e) => setAmountPaid(e.target.value)}
                                        className={`w-full px-4 py-2.5 rounded-xl border ${errors.amountPaid ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                        placeholder="Ej: 3000000"
                                    />
                                    {errors.amountPaid && <p className="mt-1 text-xs text-red-500">{errors.amountPaid}</p>}
                                </div>
                            )}

                            {/* Total calculado */}
                            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-primary-50 border border-primary-100 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-primary-700">Total Calculado:</span>
                                    <span className="text-xl font-bold text-primary-700">${calculatedTotal}</span>
                                </div>
                                {paymentType === "parcial" && amountPaid && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-amber-600">Saldo pendiente:</span>
                                        <span className="font-bold text-amber-700">${pendingBalance}</span>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-500/20 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300"
                            >
                                Registrar Compra
                            </button>
                        </form>

                        {/* Indicador de stock */}
                        <div className="mt-4 p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2">
                            <div className={`w-2.5 h-2.5 rounded-full ${stock.currentStock > 1000 ? "bg-emerald-500" : stock.currentStock > 500 ? "bg-amber-500" : "bg-red-500"}`} />
                            <span className="text-sm text-gray-600">
                                Stock actual: <span className="font-bold">{stock.currentStock.toLocaleString()} gal</span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Historial de Compras */}
                <div className="xl:col-span-2">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h2 className="text-lg font-semibold text-gray-800">
                                Historial de Compras ({entries.length})
                            </h2>
                        </div>

                        {entries.length === 0 ? (
                            <div className="p-12 text-center">
                                <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <p className="text-gray-400">No hay compras registradas</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-gray-50">
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Galones</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Precio/Gal</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Mula</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Pago</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {entries
                                            .slice()
                                            .reverse()
                                            .map((entry) => (
                                                <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-4 text-sm text-gray-600">{entry.date}</td>
                                                    <td className="px-4 py-4">
                                                        <span className="font-semibold text-gray-900 text-sm">{entry.gallons.toLocaleString()}</span>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-600">
                                                        ${entry.pricePerGallon.toLocaleString()}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="font-semibold text-primary-600 text-sm">
                                                            ${entry.total.toLocaleString()}
                                                        </span>
                                                        {entry.paymentType === "parcial" && (
                                                            <div className="text-xs text-amber-600 mt-0.5">
                                                                Pagado: ${entry.amountPaid.toLocaleString()} | Pendiente: ${entry.pendingBalance.toLocaleString()}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 text-xs font-mono">{entry.truckPlate}</span>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600 text-xs font-medium">
                                                            {getPaymentMethodLabel(entry.paymentMethod)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {entry.paymentStatus === "pendiente" ? (
                                                            <button
                                                                onClick={() => { setAbonoEntryId(entry.id); setAbonoAmount(""); setAbonoError(""); }}
                                                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 transition-colors cursor-pointer"
                                                                title="Clic para registrar abono"
                                                            >
                                                                ⏳ Pendiente
                                                            </button>
                                                        ) : (
                                                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                ✓ Pagado
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal de abono */}
            {abonoEntryId && abonoEntry && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">Registrar Abono — Compra</h3>
                        <p className="text-sm text-gray-500 mb-4">{abonoEntry.truckPlate} — {abonoEntry.date}</p>

                        <div className="space-y-2 mb-4 p-3 rounded-xl bg-gray-50 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Total compra:</span>
                                <span className="font-semibold">${abonoEntry.total.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Ya abonado:</span>
                                <span className="font-semibold text-emerald-600">${abonoEntry.amountPaid.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between border-t border-gray-200 pt-2">
                                <span className="text-amber-700 font-medium">Saldo pendiente:</span>
                                <span className="font-bold text-amber-700">${abonoEntry.pendingBalance.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Monto a abonar ($COP)</label>
                            <input
                                type="number"
                                step="1000"
                                value={abonoAmount}
                                onChange={(e) => { setAbonoAmount(e.target.value); setAbonoError(""); }}
                                className={`w-full px-4 py-2.5 rounded-xl border ${abonoError ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                placeholder={`Máx: $${abonoEntry.pendingBalance.toLocaleString()}`}
                                autoFocus
                            />
                            {abonoError && <p className="mt-1 text-xs text-red-500">{abonoError}</p>}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => { setAbonoEntryId(null); setAbonoAmount(""); setAbonoError(""); }}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleAbonoConfirm}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all"
                            >
                                Confirmar Abono
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
