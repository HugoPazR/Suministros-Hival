"use client";

import { useState, FormEvent, useRef, useEffect } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Sale, PaymentMethod, PaymentType } from "@/types";

/** Fecha actual en zona horaria Colombia (America/Bogota, UTC-5) */
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

export default function VentasPage() {
    const { clients, sales, stock, addSale, updateSalePayment, editSale, deleteSale } = useData();
    const { isAdmin, userProfile } = useAuth();

    // ── Estado PIN: controla abono, edición y eliminación ──
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState("");
    type PinAction =
        | { type: "abono"; saleId: string; amount: number }
        | { type: "edit"; data: Parameters<typeof editSale>[1] & { id: string } }
        | { type: "delete"; saleId: string };
    const [pendingPinAction, setPendingPinAction] = useState<PinAction | null>(null);
    // Keep legacy alias for existing abono code
    const pendingAbono = pendingPinAction?.type === "abono" ? pendingPinAction : null;

    // ── Edit sale state ──
    const [editingSale, setEditingSale] = useState<Sale | null>(null);
    const [editClientId, setEditClientId] = useState("");
    const [editGallons, setEditGallons] = useState("");
    const [editPrice, setEditPrice] = useState("");
    const [editPayMethod, setEditPayMethod] = useState<PaymentMethod>("efectivo");
    const [editPayType, setEditPayType] = useState<PaymentType>("total");
    const [editAmountPaid, setEditAmountPaid] = useState("");
    const [editDate, setEditDate] = useState("");
    const [editErrorMsg, setEditErrorMsg] = useState("");

    // ── Delete confirm state ──
    const [deletingSaleId, setDeletingSaleId] = useState<string | null>(null);
    const deletingSale = sales.find((s) => s.id === deletingSaleId);

    // Estado del formulario
    const [clientId, setClientId] = useState("");
    const [gallons, setGallons] = useState("");
    const [pricePerGallon, setPricePerGallon] = useState("8000.00");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
    const [paymentType, setPaymentType] = useState<PaymentType>("total");
    const [amountPaid, setAmountPaid] = useState("");
    const [date, setDate] = useState(today);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [success, setSuccess] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    // Modal de abono
    const [abonoSaleId, setAbonoSaleId] = useState<string | null>(null);
    const [abonoAmount, setAbonoAmount] = useState("");
    const [abonoError, setAbonoError] = useState("");
    const abonoSale = sales.find((s) => s.id === abonoSaleId);

    const handleAbonoConfirm = async () => {
        const amount = parseFloat(abonoAmount);
        if (!abonoAmount || isNaN(amount) || amount <= 0) {
            setAbonoError("Ingrese un monto válido");
            return;
        }
        if (abonoSale && amount > abonoSale.pendingBalance) {
            setAbonoError(`El abono no puede superar el saldo pendiente ($${abonoSale.pendingBalance.toLocaleString()})`);
            return;
        }
        setPendingPinAction({ type: "abono", saleId: abonoSaleId!, amount });
        setAbonoSaleId(null);
        setPinInput(""); setPinError("");
    };

    const handlePinConfirm = async () => {
        if (!pendingPinAction) return;
        if (pinInput !== (userProfile?.pin ?? "")) {
            setPinError("PIN incorrecto. Inténtalo de nuevo.");
            return;
        }
        if (pendingPinAction.type === "abono") {
            await updateSalePayment(pendingPinAction.saleId, pendingPinAction.amount);
        } else if (pendingPinAction.type === "edit") {
            const { id, ...data } = pendingPinAction.data;
            const result = await editSale(id, data);
            if (!result.success) { setPinError(result.error ?? "Error al editar"); return; }
            setEditingSale(null);
        } else if (pendingPinAction.type === "delete") {
            await deleteSale(pendingPinAction.saleId);
            setDeletingSaleId(null);
        }
        setPendingPinAction(null); setPinInput(""); setPinError("");
        setAbonoAmount(""); setAbonoError("");
    };

    // ── Abrir modal edición ──
    const startEditSale = (sale: Sale) => {
        setEditingSale(sale);
        setEditClientId(sale.clientId);
        setEditGallons(String(sale.gallons));
        setEditPrice(String(sale.pricePerGallon));
        setEditPayMethod(sale.paymentMethod);
        setEditPayType(sale.paymentType);
        setEditAmountPaid(String(sale.amountPaid));
        setEditDate(sale.date);
        setEditErrorMsg("");
    };

    const handleEditSubmit = () => {
        if (!editingSale) return;
        const g = parseFloat(editGallons);
        const p = parseFloat(editPrice);
        if (!editClientId || isNaN(g) || g <= 0 || isNaN(p) || p <= 0 || !editDate) {
            setEditErrorMsg("Completa todos los campos correctamente");
            return;
        }
        const clientName = clients.find((c) => c.id === editClientId)?.name ?? editingSale.clientName;
        const ap = editPayType === "total" ? 0 : parseFloat(editAmountPaid);
        setPendingPinAction({
            type: "edit",
            data: {
                id: editingSale.id,
                clientId: editClientId,
                clientName,
                gallons: g,
                pricePerGallon: p,
                paymentMethod: editPayMethod,
                paymentType: editPayType,
                amountPaid: isNaN(ap) ? 0 : ap,
                date: editDate,
            },
        });
        setPinInput(""); setPinError("");
    };

    // Búsqueda de cliente
    const [clientSearch, setClientSearch] = useState("");
    const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
    const clientRef = useRef<HTMLDivElement>(null);

    // Filtros del historial
    const [filterStatus, setFilterStatus] = useState<"" | "pagado" | "pendiente">("");
    const [filterPayment, setFilterPayment] = useState<"" | "efectivo" | "transferencia" | "credito">("");
    const [filterYear, setFilterYear] = useState("");
    const [filterMonth, setFilterMonth] = useState("");

    const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    const availableYears = Array.from(
        new Set(sales.map((s) => s.date.slice(0, 4)))
    ).sort((a, b) => b.localeCompare(a));

    const hasFilters = filterStatus || filterPayment || filterYear || filterMonth;

    const histFilteredSales = sales.filter((s) => {
        if (filterStatus && s.paymentStatus !== filterStatus) return false;
        if (filterPayment && s.paymentMethod !== filterPayment) return false;
        if (filterYear && !s.date.startsWith(filterYear)) return false;
        if (filterMonth && filterYear) {
            const prefix = `${filterYear}-${filterMonth.padStart(2, "0")}`;
            if (!s.date.startsWith(prefix)) return false;
        }
        return true;
    });

    const clearFilters = () => {
        setFilterStatus(""); setFilterPayment(""); setFilterYear(""); setFilterMonth("");
    };

    // Cerrar dropdown al hacer clic fuera
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (clientRef.current && !clientRef.current.contains(e.target as Node)) {
                setClientDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const filteredClients = clients.filter((c) => {
        const q = clientSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.vehiclePlate.toLowerCase().includes(q);
    });

    const selectedClient = clients.find((c) => c.id === clientId);

    // Cálculos automáticos
    const calculatedTotal =
        gallons && pricePerGallon
            ? (parseFloat(gallons) * parseFloat(pricePerGallon)).toFixed(2)
            : "0.00";

    const pendingBalance =
        paymentType === "parcial" && amountPaid
            ? (parseFloat(calculatedTotal) - parseFloat(amountPaid)).toFixed(2)
            : "0.00";

    /** Validar formulario */
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!clientId) newErrors.clientId = "Seleccione un cliente";
        if (!gallons || parseFloat(gallons) <= 0)
            newErrors.gallons = "Ingrese una cantidad válida";
        if (!pricePerGallon || parseFloat(pricePerGallon) <= 0)
            newErrors.pricePerGallon = "Ingrese un precio válido";
        if (!date) newErrors.date = "La fecha es requerida";
        else if (date > today) newErrors.date = "La fecha no puede ser futura";
        if (paymentType === "parcial") {
            if (!amountPaid || parseFloat(amountPaid) <= 0)
                newErrors.amountPaid = "Ingrese el monto pagado";
            else if (parseFloat(amountPaid) >= parseFloat(calculatedTotal))
                newErrors.amountPaid =
                    "El monto pagado debe ser menor al total para pago parcial";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    /** Manejar envío */
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        if (!validate()) return;

        const client = clients.find((c) => c.id === clientId);
        if (!client) return;

        const result = await addSale({
            clientId,
            clientName: client.name,
            gallons: parseFloat(gallons),
            pricePerGallon: parseFloat(pricePerGallon),
            paymentMethod,
            paymentType,
            amountPaid:
                paymentType === "total"
                    ? parseFloat(calculatedTotal)
                    : parseFloat(amountPaid),
            date,
        });

        if (result.success) {
            // Limpiar formulario
            setClientId("");
            setGallons("");
            setAmountPaid("");
            setPaymentType("total");
            setErrors({});
            setSuccess("Venta registrada exitosamente");
            setTimeout(() => setSuccess(""), 3000);
        } else {
            setErrorMsg(result.error || "Error al registrar la venta");
        }
    };

    // Obtener label del método de pago
    const getPaymentMethodLabel = (method: PaymentMethod) => {
        switch (method) {
            case "efectivo":
                return "Efectivo";
            case "transferencia":
                return "Transferencia";
            case "credito":
                return "Crédito";
        }
    };

    return (
        <div className="space-y-6">
            {/* Título */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Ventas</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Registra y gestiona las ventas de diesel a clientes
                </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Formulario — todos los roles */}
                <div className="xl:col-span-1">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Nueva Venta
                        </h2>

                        {success && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm animate-fade-in">
                                ✓ {success}
                            </div>
                        )}

                        {errorMsg && (
                            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm animate-fade-in flex items-center gap-2">
                                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {errorMsg}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Fecha */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Fecha
                                </label>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    max={today}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.date ? "border-red-300 bg-red-50" : "border-gray-200"
                                        } text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                />
                                {errors.date && (
                                    <p className="mt-1 text-xs text-red-500">{errors.date}</p>
                                )}
                            </div>

                            {/* Cliente — combobox con búsqueda */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cliente</label>
                                <div className="relative" ref={clientRef}>
                                    <div
                                        className={`w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border ${errors.clientId ? "border-red-300 bg-red-50" : "border-gray-200"
                                            } bg-white text-sm cursor-text focus-within:border-primary-400 transition-colors`}
                                        onClick={() => setClientDropdownOpen(true)}
                                    >
                                        {selectedClient && !clientDropdownOpen ? (
                                            <span className="flex-1 text-gray-900 truncate">
                                                {selectedClient.name}
                                                <span className="ml-2 text-gray-400 font-mono text-xs">{selectedClient.vehiclePlate}</span>
                                            </span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={clientSearch}
                                                onChange={(e) => { setClientSearch(e.target.value); setClientId(""); setClientDropdownOpen(true); }}
                                                onFocus={() => setClientDropdownOpen(true)}
                                                className="flex-1 outline-none bg-transparent text-gray-900 placeholder-gray-400"
                                                placeholder="Buscar por nombre o placa..."
                                                autoComplete="off"
                                            />
                                        )}
                                        {selectedClient && !clientDropdownOpen && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setClientId(""); setClientSearch(""); setClientDropdownOpen(true); }}
                                                className="text-gray-400 hover:text-gray-600"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        )}
                                        {(!selectedClient || clientDropdownOpen) && (
                                            <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                            </svg>
                                        )}
                                    </div>

                                    {clientDropdownOpen && (
                                        <div className="absolute z-30 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                            {filteredClients.length === 0 ? (
                                                <p className="px-4 py-3 text-sm text-gray-400">No se encontraron clientes</p>
                                            ) : (
                                                filteredClients.map((client) => (
                                                    <button
                                                        key={client.id}
                                                        type="button"
                                                        onClick={() => { setClientId(client.id); setClientSearch(""); setClientDropdownOpen(false); }}
                                                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-primary-50 transition-colors flex items-center justify-between ${clientId === client.id ? "bg-primary-50 text-primary-700 font-medium" : "text-gray-900"
                                                            }`}
                                                    >
                                                        <span>{client.name}</span>
                                                        <span className="text-xs font-mono text-gray-400">{client.vehiclePlate}</span>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                                {errors.clientId && <p className="mt-1 text-xs text-red-500">{errors.clientId}</p>}
                            </div>

                            {/* Galones */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Cantidad de Galones
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={gallons}
                                    onChange={(e) => setGallons(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.gallons
                                        ? "border-red-300 bg-red-50"
                                        : "border-gray-200"
                                        } text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: 100"
                                />
                                {errors.gallons && (
                                    <p className="mt-1 text-xs text-red-500">{errors.gallons}</p>
                                )}
                            </div>

                            {/* Precio por galón */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Precio por Galón ($COP)
                                </label>
                                <input
                                    type="number"
                                    step="1000"
                                    value={pricePerGallon}
                                    onChange={(e) => setPricePerGallon(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.pricePerGallon
                                        ? "border-red-300 bg-red-50"
                                        : "border-gray-200"
                                        } text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: 8000"
                                />
                                {errors.pricePerGallon && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.pricePerGallon}
                                    </p>
                                )}
                            </div>

                            {/* Método de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Método de Pago
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(
                                        ["efectivo", "transferencia", "credito"] as PaymentMethod[]
                                    ).map((method) => (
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
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Tipo de Pago
                                </label>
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
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Monto Pagado ($)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={amountPaid}
                                        onChange={(e) => setAmountPaid(e.target.value)}
                                        className={`w-full px-4 py-2.5 rounded-xl border ${errors.amountPaid
                                            ? "border-red-300 bg-red-50"
                                            : "border-gray-200"
                                            } text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                        placeholder="Ej: 200000"
                                    />
                                    {errors.amountPaid && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {errors.amountPaid}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Resumen de la venta */}
                            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-primary-50 border border-primary-100 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-primary-600">Total de la venta:</span>
                                    <span className="font-bold text-primary-700">
                                        ${calculatedTotal}
                                    </span>
                                </div>
                                {paymentType === "parcial" && amountPaid && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-amber-600">Saldo pendiente:</span>
                                        <span className="font-bold text-amber-700">
                                            ${pendingBalance}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-500/20 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300"
                            >
                                Registrar Venta
                            </button>
                        </form>

                        {/* Indicador de stock */}
                        <div className="mt-4 p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2">
                            <div
                                className={`w-2.5 h-2.5 rounded-full ${stock.currentStock > 1000
                                    ? "bg-emerald-500"
                                    : stock.currentStock > 500
                                        ? "bg-amber-500"
                                        : "bg-red-500"
                                    }`}
                            />
                            <span className="text-sm text-gray-600">
                                Stock disponible:{" "}
                                <span className="font-bold">
                                    {stock.currentStock.toLocaleString()} gal
                                </span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Historial de Ventas */}
                <div className="xl:col-span-2">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        {/* Header */}
                        <div className="p-5 border-b border-gray-100">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-gray-800">
                                    Historial de Ventas
                                    <span className="ml-2 text-sm font-normal text-gray-400">
                                        ({histFilteredSales.length}
                                        {hasFilters ? ` de ${sales.length}` : ""})
                                    </span>
                                </h2>
                                {hasFilters && (
                                    <button onClick={clearFilters} className="text-xs text-primary-600 hover:underline">
                                        Limpiar filtros
                                    </button>
                                )}
                            </div>

                            {/* Filtros */}
                            <div className="flex flex-wrap gap-3">
                                {/* Estado */}
                                <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-xl px-1 py-1">
                                    {([["", "Todos"], ["pagado", "✓ Pagado"], ["pendiente", "⏳ Pendiente"]] as const).map(([val, label]) => (
                                        <button
                                            key={val}
                                            onClick={() => setFilterStatus(val)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filterStatus === val
                                                ? "bg-white shadow-sm text-gray-900"
                                                : "text-gray-500 hover:text-gray-700"
                                                }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                {/* Método de pago */}
                                <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-xl px-1 py-1">
                                    {([["", "Todos"], ["efectivo", "Efectivo"], ["transferencia", "Transfer."], ["credito", "Crédito"]] as const).map(([val, label]) => (
                                        <button
                                            key={val}
                                            onClick={() => setFilterPayment(val)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filterPayment === val
                                                ? "bg-white shadow-sm text-gray-900"
                                                : "text-gray-500 hover:text-gray-700"
                                                }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                {/* Mes */}
                                <div className="flex items-center gap-2">
                                    <select
                                        value={filterYear}
                                        onChange={(e) => { setFilterYear(e.target.value); if (!e.target.value) setFilterMonth(""); }}
                                        className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs text-gray-700 bg-white focus:border-primary-400 transition-colors"
                                    >
                                        <option value="">Año</option>
                                        {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                    {filterYear && (
                                        <select
                                            value={filterMonth}
                                            onChange={(e) => setFilterMonth(e.target.value)}
                                            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs text-gray-700 bg-white focus:border-primary-400 transition-colors"
                                        >
                                            <option value="">Todos los meses</option>
                                            {MONTH_NAMES.map((name, i) => (
                                                <option key={i + 1} value={String(i + 1).padStart(2, "0")}>{name}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>
                        </div>

                        {histFilteredSales.length === 0 ? (
                            <div className="p-12 text-center">
                                <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                                </svg>
                                <p className="text-gray-400">{sales.length === 0 ? "No hay ventas registradas" : "Sin resultados con los filtros aplicados"}</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-gray-50">
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Cliente</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Galones</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Método</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                            {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Acción</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {histFilteredSales
                                            .slice()
                                            .reverse()
                                            .map((sale) => (
                                                <tr
                                                    key={sale.id}
                                                    className="hover:bg-gray-50 transition-colors"
                                                >
                                                    <td className="px-4 py-4 text-sm text-gray-600">
                                                        {sale.date}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div>
                                                            <span className="font-medium text-gray-900 text-sm">
                                                                {sale.clientName}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm font-semibold text-gray-900">
                                                        {sale.gallons.toLocaleString()}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="font-semibold text-primary-600 text-sm">
                                                            ${sale.total.toLocaleString()}
                                                        </span>
                                                        {sale.paymentType === "parcial" && (
                                                            <div className="text-xs text-amber-600 mt-0.5">
                                                                Pagado: ${sale.amountPaid} | Pendiente: $
                                                                {sale.pendingBalance}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600 text-xs font-medium">
                                                            {getPaymentMethodLabel(sale.paymentMethod)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {sale.paymentStatus === "pendiente" && isAdmin ? (
                                                            <button
                                                                onClick={() => { setAbonoSaleId(sale.id); setAbonoAmount(""); setAbonoError(""); }}
                                                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 transition-colors cursor-pointer"
                                                                title="Clic para registrar abono"
                                                            >
                                                                ⏳ Pendiente
                                                            </button>
                                                        ) : sale.paymentStatus === "pendiente" ? (
                                                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                                                ⏳ Pendiente
                                                            </span>
                                                        ) : (
                                                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                ✓ Pagado
                                                            </span>
                                                        )}
                                                    </td>
                                                    {isAdmin && (
                                                        <td className="px-4 py-4 text-right">
                                                            <div className="flex justify-end gap-1">
                                                                <button
                                                                    onClick={() => startEditSale(sale)}
                                                                    className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                                                    title="Editar venta"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </button>
                                                                <button
                                                                    onClick={() => setDeletingSaleId(sale.id)}
                                                                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                                    title="Eliminar venta"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Modal editar venta ───────────────────────────── */}
            {editingSale && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">Editar Venta</h3>
                            <button onClick={() => setEditingSale(null)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>

                        {editErrorMsg && (
                            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{editErrorMsg}</div>
                        )}

                        <div className="space-y-4">
                            {/* Fecha */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                                <input type="date" value={editDate} max={today}
                                    onChange={(e) => setEditDate(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors" />
                            </div>

                            {/* Cliente */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cliente</label>
                                <select value={editClientId} onChange={(e) => setEditClientId(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors">
                                    <option value="">Selecciona un cliente</option>
                                    {clients.map((c) => (
                                        <option key={c.id} value={c.id}>{c.name} — {c.vehiclePlate}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Galones */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Galones</label>
                                <input type="number" step="0.1" value={editGallons}
                                    onChange={(e) => setEditGallons(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors" />
                            </div>

                            {/* Precio por galón */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Precio por Galón ($COP)</label>
                                <input type="number" step="1000" value={editPrice}
                                    onChange={(e) => setEditPrice(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors" />
                            </div>

                            {/* Método de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Método de Pago</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["efectivo", "transferencia", "credito"] as PaymentMethod[]).map((m) => (
                                        <button key={m} type="button" onClick={() => setEditPayMethod(m)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${editPayMethod === m ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            {getPaymentMethodLabel(m)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Tipo de pago */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Pago</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(["total", "parcial"] as PaymentType[]).map((t) => (
                                        <button key={t} type="button" onClick={() => setEditPayType(t)}
                                            className={`py-2 px-3 rounded-xl text-sm font-medium border transition-all ${editPayType === t ? "bg-primary-50 border-primary-300 text-primary-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                                            {t === "total" ? "Total" : "Parcial"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {editPayType === "parcial" && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Monto Abonado ($)</label>
                                    <input type="number" step="1000" value={editAmountPaid}
                                        onChange={(e) => setEditAmountPaid(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors" />
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setEditingSale(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors">
                                Cancelar
                            </button>
                            <button onClick={handleEditSubmit}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all">
                                Continuar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Modal confirmar eliminación ─────────────────── */}
            {deletingSaleId && deletingSale && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">Eliminar Venta</h3>
                                <p className="text-xs text-gray-500">{deletingSale.clientName} — {deletingSale.date}</p>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-5">Esta acción es irreversible. Se restaurará el stock de <span className="font-semibold">{deletingSale.gallons} galones</span>.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setDeletingSaleId(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors">
                                Cancelar
                            </button>
                            <button onClick={() => { setPendingPinAction({ type: "delete", saleId: deletingSaleId }); setDeletingSaleId(null); setPinInput(""); setPinError(""); }}
                                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all">
                                Continuar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de abono */}
            {abonoSaleId && abonoSale && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">Registrar Abono</h3>
                        <p className="text-sm text-gray-500 mb-4">{abonoSale.clientName} &mdash; {abonoSale.date}</p>

                        <div className="space-y-2 mb-4 p-3 rounded-xl bg-gray-50 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Total venta:</span>
                                <span className="font-semibold">${abonoSale.total.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Ya abonado:</span>
                                <span className="font-semibold text-emerald-600">${abonoSale.amountPaid.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between border-t border-gray-200 pt-2">
                                <span className="text-amber-700 font-medium">Saldo pendiente:</span>
                                <span className="font-bold text-amber-700">${abonoSale.pendingBalance.toLocaleString()}</span>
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
                                placeholder={`Máx: $${abonoSale.pendingBalance.toLocaleString()}`}
                                autoFocus
                            />
                            {abonoError && <p className="mt-1 text-xs text-red-500">{abonoError}</p>}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => { setAbonoSaleId(null); setAbonoAmount(""); setAbonoError(""); }}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleAbonoConfirm}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all"
                            >
                                Continuar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de verificación de PIN (abono, editar, eliminar) */}
            {pendingPinAction && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                                <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">Verificar Identidad</h3>
                                <p className="text-xs text-gray-500">
                                    {pendingPinAction.type === "abono" && "Confirmar el abono"}
                                    {pendingPinAction.type === "edit" && "Confirmar edición de la venta"}
                                    {pendingPinAction.type === "delete" && "Confirmar eliminación de la venta"}
                                </p>
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">PIN de Modificación</label>
                            <input
                                type="password"
                                inputMode="numeric"
                                value={pinInput}
                                onChange={(e) => { setPinInput(e.target.value.replace(/\D/g, "")); setPinError(""); }}
                                onKeyDown={(e) => { if (e.key === "Enter") handlePinConfirm(); }}
                                className={`w-full px-4 py-2.5 rounded-xl border ${pinError ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors tracking-widest text-center text-lg`}
                                placeholder="••••"
                                maxLength={8}
                                autoFocus
                            />
                            {pinError && <p className="mt-1 text-xs text-red-500 text-center">{pinError}</p>}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => { setPendingPinAction(null); setPinInput(""); setPinError(""); }}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handlePinConfirm}
                                className={`flex-1 py-2.5 rounded-xl text-white text-sm font-medium hover:shadow-lg transition-all ${pendingPinAction.type === "delete"
                                        ? "bg-red-500 hover:bg-red-600"
                                        : "bg-gradient-to-r from-primary-600 to-primary-500"
                                    }`}
                            >
                                {pendingPinAction.type === "abono" && "Confirmar Abono"}
                                {pendingPinAction.type === "edit" && "Confirmar Edición"}
                                {pendingPinAction.type === "delete" && "Confirmar Eliminación"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
