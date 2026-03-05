"use client";

import { useState, FormEvent } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Client } from "@/types";

/** Fecha actual en zona horaria Colombia (America/Bogota, UTC-5) */
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

/** Formato exacto de placa: ABC-123 */
const PLATE_REGEX = /^[A-Z]{3}-\d{3}$/;
/** Solo dígitos exactamente 10 */
const PHONE_REGEX = /^\d{10}$/;

/**
 * Auto-formatea placa a ABC-123:
 * - Posiciones 0-2: solo letras (A-Z)
 * - Posición 3: guión automático
 * - Posiciones 4-6: solo dígitos
 */
function formatPlate(raw: string): string {
    // Separar lo que viene antes y después del guión
    const clean = raw.replace(/-/g, "");
    const letters = clean.slice(0, 3).replace(/[^A-Za-z]/g, "").toUpperCase();
    const digits = clean.slice(3, clean.length).replace(/\D/g, "").slice(0, 3);
    if (letters.length < 3) return letters;
    return letters + "-" + digits;
}

export default function ClientesPage() {
    const { clients, addClient, editClient, deleteClient } = useData();
    const { isAdmin } = useAuth();

    // ── Formulario alta ──────────────────────────────────────────
    const [name, setName] = useState("");
    const [vehiclePlate, setVehiclePlate] = useState("");
    const [phone, setPhone] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [success, setSuccess] = useState("");

    // ── Edición ──────────────────────────────────────────────────
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState("");
    const [editPlate, setEditPlate] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editErrors, setEditErrors] = useState<Record<string, string>>({});

    // ── Filtros ──────────────────────────────────────────────────
    const [filterName, setFilterName] = useState("");
    const [filterPlate, setFilterPlate] = useState("");

    const filteredClients = clients.filter((c) => {
        const matchName = c.name.toLowerCase().includes(filterName.toLowerCase());
        const matchPlate = c.vehiclePlate.toLowerCase().includes(filterPlate.toLowerCase());
        return matchName && matchPlate;
    });

    /** Validar formulario de alta */
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!name.trim()) newErrors.name = "El nombre es requerido";
        const plate = vehiclePlate.trim().toUpperCase();
        if (!plate) {
            newErrors.vehiclePlate = "La placa es requerida";
        } else if (!PLATE_REGEX.test(plate)) {
            newErrors.vehiclePlate = "Formato inválido. Use ABC-1234 o ABC-123";
        }
        if (!phone.trim()) {
            newErrors.phone = "El teléfono es requerido";
        } else if (!PHONE_REGEX.test(phone.trim())) {
            newErrors.phone = "Debe ser exactamente 10 dígitos numéricos";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    /** Validar formulario de edición */
    const validateEdit = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!editName.trim()) newErrors.editName = "El nombre es requerido";
        const plate = editPlate.trim().toUpperCase();
        if (!plate) {
            newErrors.editPlate = "La placa es requerida";
        } else if (!PLATE_REGEX.test(plate)) {
            newErrors.editPlate = "Formato inválido. Use ABC-1234 o ABC-123";
        }
        if (!editPhone.trim()) {
            newErrors.editPhone = "El teléfono es requerido";
        } else if (!PHONE_REGEX.test(editPhone.trim())) {
            newErrors.editPhone = "Debe ser exactamente 10 dígitos numéricos";
        }
        setEditErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    /** Enviar formulario de alta */
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        await addClient({
            name: name.trim(),
            vehiclePlate: vehiclePlate.trim().toUpperCase(),
            phone: phone.trim(),
        });
        setName(""); setVehiclePlate(""); setPhone(""); setErrors({});
        setSuccess("Cliente agregado exitosamente");
        setTimeout(() => setSuccess(""), 3000);
    };

    /** Abrir modal de edición */
    const startEdit = (client: Client) => {
        setEditingId(client.id);
        setEditName(client.name);
        setEditPlate(client.vehiclePlate);
        setEditPhone(client.phone);
        setEditErrors({});
    };

    /** Guardar edición */
    const handleEditSave = async () => {
        if (!validateEdit() || !editingId) return;
        await editClient(editingId, {
            name: editName.trim(),
            vehiclePlate: editPlate.trim().toUpperCase(),
            phone: editPhone.trim(),
        });
        setEditingId(null);
    };

    /** Eliminar con confirmación */
    const handleDelete = async (id: string, clientName: string) => {
        if (window.confirm(`¿Estás seguro de eliminar al cliente "${clientName}"?`)) {
            await deleteClient(id);
        }
    };

    return (
        <div className="space-y-6">
            {/* Título */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
                <p className="text-gray-500 text-sm mt-1">Gestiona los clientes de la estación</p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Formulario nuevo cliente — todos los roles */}
                <div className="xl:col-span-1">
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                            Nuevo Cliente
                        </h2>

                        {success && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm animate-fade-in">
                                ✓ {success}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.name ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: Juan Pérez"
                                />
                                {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Placa del Vehículo</label>
                                <input
                                    type="text"
                                    value={vehiclePlate}
                                    onChange={(e) => setVehiclePlate(formatPlate(e.target.value))}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.vehiclePlate ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors uppercase`}
                                    placeholder="Ej: ABC-123"
                                    maxLength={7}
                                />
                                {errors.vehiclePlate ? (
                                    <p className="mt-1 text-xs text-red-500">{errors.vehiclePlate}</p>
                                ) : (
                                    <p className="mt-1 text-xs text-gray-400">Formato: ABC-123 (el guión se agrega automáticamente)</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Número de Teléfono</label>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${errors.phone ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: 3001234567"
                                    maxLength={10}
                                />
                                {errors.phone ? (
                                    <p className="mt-1 text-xs text-red-500">{errors.phone}</p>
                                ) : (
                                    <p className="mt-1 text-xs text-gray-400">10 dígitos numéricos ({phone.length}/10)</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-500/20 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300"
                            >
                                Agregar Cliente
                            </button>
                        </form>
                    </div>
                </div>

                {/* Tabla de clientes */}
                <div className="xl:col-span-2 space-y-4">
                    {/* Filtros */}
                    <div className="bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={filterName}
                                onChange={(e) => setFilterName(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-primary-400 transition-colors"
                                placeholder="Filtrar por nombre..."
                            />
                        </div>
                        <div className="flex-1 relative">
                            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                            </svg>
                            <input
                                type="text"
                                value={filterPlate}
                                onChange={(e) => setFilterPlate(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 uppercase focus:border-primary-400 transition-colors"
                                placeholder="Filtrar por placa..."
                            />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-gray-800">
                                Lista de Clientes ({filteredClients.length})
                            </h2>
                            {(filterName || filterPlate) && (
                                <button
                                    onClick={() => { setFilterName(""); setFilterPlate(""); }}
                                    className="text-xs text-primary-600 hover:underline"
                                >
                                    Limpiar filtros
                                </button>
                            )}
                        </div>

                        {filteredClients.length === 0 ? (
                            <div className="p-12 text-center">
                                <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <p className="text-gray-400">
                                    {clients.length === 0 ? "No hay clientes registrados" : "No se encontraron clientes con esos filtros"}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-gray-50">
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Nombre</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Placa</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Teléfono</th>
                                            {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredClients.map((client) => (
                                            <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                                                            {client.name.charAt(0)}
                                                        </div>
                                                        <span className="font-medium text-gray-900 text-sm">{client.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 text-sm font-mono">{client.vehiclePlate}</span>
                                                </td>
                                                <td className="px-4 py-4 text-gray-600 text-sm">{client.phone}</td>
                                                {isAdmin && (
                                                    <td className="px-4 py-4 text-right flex justify-end gap-1">
                                                        <button
                                                            onClick={() => startEdit(client)}
                                                            className="p-2 rounded-lg text-blue-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                                            title="Editar cliente"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(client.id, client.name)}
                                                            className="p-2 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                            title="Eliminar cliente"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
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

            {/* Modal de edición */}
            {editingId && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Editar Cliente
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${editErrors.editName ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                />
                                {editErrors.editName && <p className="mt-1 text-xs text-red-500">{editErrors.editName}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Placa del Vehículo</label>
                                <input
                                    type="text"
                                    value={editPlate}
                                    onChange={(e) => setEditPlate(formatPlate(e.target.value))}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${editErrors.editPlate ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors uppercase`}
                                    maxLength={7}
                                />
                                {editErrors.editPlate ? (
                                    <p className="mt-1 text-xs text-red-500">{editErrors.editPlate}</p>
                                ) : (
                                    <p className="mt-1 text-xs text-gray-400">Formato: ABC-123 (el guión se agrega automáticamente)</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Número de Teléfono</label>
                                <input
                                    type="tel"
                                    value={editPhone}
                                    onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, ""))}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${editErrors.editPhone ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    maxLength={10}
                                />
                                {editErrors.editPhone ? (
                                    <p className="mt-1 text-xs text-red-500">{editErrors.editPhone}</p>
                                ) : (
                                    <p className="mt-1 text-xs text-gray-400">10 dígitos ({editPhone.length}/10)</p>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setEditingId(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleEditSave}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all"
                            >
                                Guardar Cambios
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
