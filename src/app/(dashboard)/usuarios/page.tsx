"use client";

import { useState, FormEvent, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useUsers } from "@/context/UserContext";
import { useRouter } from "next/navigation";
import { UserRole, UserStatus, AppUser } from "@/types";

const STATUS_LABELS: Record<UserStatus, string> = {
    activo: "Activo",
    inactivo: "Inactivo",
    suspendido: "Suspendido",
};

const STATUS_COLORS: Record<UserStatus, string> = {
    activo: "bg-emerald-50 text-emerald-700 border-emerald-200",
    inactivo: "bg-gray-100 text-gray-600 border-gray-200",
    suspendido: "bg-red-50 text-red-700 border-red-200",
};

export default function UsuariosPage() {
    const { isAdmin, userProfile } = useAuth();
    const { appUsers, usersLoading, createUser, updateUser } = useUsers();
    const router = useRouter();

    // Redirigir si no es admin
    useEffect(() => {
        if (!isAdmin) router.push("/dashboard");
    }, [isAdmin, router]);

    // ── Modal crear usuario ──────────────────────────────────────
    const [showCreate, setShowCreate] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [role, setRole] = useState<UserRole>("normal");
    const [status, setStatus] = useState<UserStatus>("activo");
    const [pin, setPin] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [createLoading, setCreateLoading] = useState(false);
    const [createError, setCreateError] = useState("");
    const [createSuccess, setCreateSuccess] = useState("");

    // ── Modal editar usuario ─────────────────────────────────────
    const [editingUser, setEditingUser] = useState<AppUser | null>(null);
    const [editName, setEditName] = useState("");
    const [editRole, setEditRole] = useState<UserRole>("normal");
    const [editStatus, setEditStatus] = useState<UserStatus>("activo");
    const [editPin, setEditPin] = useState("");
    const [editLoading, setEditLoading] = useState(false);

    const resetCreateForm = () => {
        setName(""); setEmail(""); setPassword(""); setConfirmPassword("");
        setRole("normal"); setStatus("activo"); setPin("");
        setFormErrors({}); setCreateError(""); setShowPassword(false);
    };

    const validateCreate = (): boolean => {
        const errs: Record<string, string> = {};
        if (!name.trim()) errs.name = "El nombre es requerido";
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            errs.email = "Correo electrónico inválido";
        if (!password || password.length < 6)
            errs.password = "La contraseña debe tener al menos 6 caracteres";
        if (password !== confirmPassword)
            errs.confirmPassword = "Las contraseñas no coinciden";
        if (role === "admin" && pin.length < 4)
            errs.pin = "El PIN debe tener al menos 4 dígitos";
        if (role === "admin" && !/^\d+$/.test(pin))
            errs.pin = "El PIN solo debe contener números";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleCreate = async (e: FormEvent) => {
        e.preventDefault();
        setCreateError("");
        if (!validateCreate()) return;
        setCreateLoading(true);
        const result = await createUser({ name, email, password, role, status, pin: role === "admin" ? pin : undefined });
        setCreateLoading(false);
        if (result.success) {
            setCreateSuccess("Usuario creado exitosamente");
            setTimeout(() => { setCreateSuccess(""); setShowCreate(false); resetCreateForm(); }, 2000);
        } else {
            setCreateError(result.error ?? "Error al crear el usuario");
        }
    };

    const startEdit = (user: AppUser) => {
        setEditingUser(user);
        setEditName(user.name);
        setEditRole(user.role);
        setEditStatus(user.status);
        setEditPin(user.pin ?? "");
    };

    const handleEdit = async () => {
        if (!editingUser) return;
        setEditLoading(true);
        await updateUser(editingUser.id, {
            name: editName,
            role: editRole,
            status: editStatus,
            pin: editRole === "admin" ? editPin : undefined,
        });
        setEditLoading(false);
        setEditingUser(null);
    };

    if (!isAdmin) return null;

    return (
        <div className="space-y-6">
            {/* Título */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Gestión de Usuarios</h1>
                    <p className="text-gray-500 text-sm mt-1">Administra los usuarios del sistema</p>
                </div>
                <button
                    onClick={() => { setShowCreate(true); resetCreateForm(); }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium shadow-lg shadow-primary-500/20 hover:shadow-xl hover:shadow-primary-500/30 transition-all duration-300"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Nuevo Usuario
                </button>
            </div>

            {/* Tabla */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-800">
                        Usuarios del Sistema
                        <span className="ml-2 text-sm font-normal text-gray-400">({appUsers.length})</span>
                    </h2>
                </div>

                {usersLoading ? (
                    <div className="p-12 text-center">
                        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto" />
                    </div>
                ) : appUsers.length === 0 ? (
                    <div className="p-12 text-center">
                        <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        <p className="text-gray-400">No hay usuarios registrados</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50">
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Usuario</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Correo</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Rol</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Creado</th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {appUsers.map((u) => (
                                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
                                                    {u.name.slice(0, 1).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900 text-sm">{u.name}</p>
                                                    {u.id === userProfile?.id && (
                                                        <p className="text-xs text-primary-500">Tú</p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-sm text-gray-600">{u.email}</td>
                                        <td className="px-4 py-4">
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${u.role === "admin"
                                                ? "bg-primary-50 text-primary-700 border-primary-200"
                                                : "bg-gray-100 text-gray-600 border-gray-200"
                                                }`}>
                                                {u.role === "admin" ? "Admin" : "Normal"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${STATUS_COLORS[u.status]}`}>
                                                {STATUS_LABELS[u.status]}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-sm text-gray-500">
                                            {new Date(u.createdAt).toLocaleDateString("es-CO")}
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button
                                                onClick={() => startEdit(u)}
                                                className="p-2 rounded-lg text-blue-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                                title="Editar usuario"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Modal crear usuario ─────────────────────────────── */}
            {showCreate && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">Nuevo Usuario</h3>
                            <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {createSuccess && (
                            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm animate-fade-in">
                                ✓ {createSuccess}
                            </div>
                        )}
                        {createError && (
                            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm animate-fade-in">
                                {createError}
                            </div>
                        )}

                        <form onSubmit={handleCreate} className="space-y-4">
                            {/* Nombre */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.name ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Ej: Juan Pérez"
                                />
                                {formErrors.name && <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>}
                            </div>

                            {/* Correo */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.email ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="correo@ejemplo.com"
                                />
                                {formErrors.email && <p className="mt-1 text-xs text-red-500">{formErrors.email}</p>}
                            </div>

                            {/* Contraseña */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={`w-full px-4 py-2.5 pr-11 rounded-xl border ${formErrors.password ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                        placeholder="Mínimo 6 caracteres"
                                    />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            {showPassword
                                                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                                : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                                            }
                                        </svg>
                                    </button>
                                </div>
                                {formErrors.password && <p className="mt-1 text-xs text-red-500">{formErrors.password}</p>}
                            </div>

                            {/* Confirmar Contraseña */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Contraseña</label>
                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.confirmPassword ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors`}
                                    placeholder="Repite la contraseña"
                                />
                                {formErrors.confirmPassword && <p className="mt-1 text-xs text-red-500">{formErrors.confirmPassword}</p>}
                            </div>

                            {/* Rol */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(["admin", "normal"] as UserRole[]).map((r) => (
                                        <button
                                            key={r}
                                            type="button"
                                            onClick={() => setRole(r)}
                                            className={`py-2.5 px-4 rounded-xl text-sm font-medium border transition-all duration-200 ${role === r
                                                ? "bg-primary-50 border-primary-300 text-primary-700"
                                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                                }`}
                                        >
                                            {r === "admin" ? "🔑 Admin" : "👤 Normal"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* PIN (solo Admin) */}
                            {role === "admin" && (
                                <div className="animate-fade-in">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        PIN de Modificación
                                        <span className="ml-1 text-xs text-gray-400">(4-8 dígitos numéricos)</span>
                                    </label>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        value={pin}
                                        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                                        className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.pin ? "border-red-300 bg-red-50" : "border-gray-200"} text-gray-900 text-sm focus:border-primary-400 transition-colors tracking-widest`}
                                        placeholder="••••"
                                        maxLength={8}
                                    />
                                    {formErrors.pin && <p className="mt-1 text-xs text-red-500">{formErrors.pin}</p>}
                                    <p className="mt-1 text-xs text-gray-400">Este PIN se solicitará para modificar ventas.</p>
                                </div>
                            )}

                            {/* Estado */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["activo", "inactivo", "suspendido"] as UserStatus[]).map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => setStatus(s)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-200 ${status === s
                                                ? `${STATUS_COLORS[s]} shadow-sm`
                                                : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                                                }`}
                                        >
                                            {STATUS_LABELS[s]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCreate(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={createLoading}
                                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {createLoading ? (
                                        <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creando...</>
                                    ) : "Crear Usuario"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Modal editar usuario ─────────────────────────────── */}
            {editingUser && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">Editar Usuario</h3>
                            <button onClick={() => setEditingUser(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Nombre */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors"
                                />
                            </div>

                            {/* Correo (solo lectura) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
                                <input
                                    type="email"
                                    value={editingUser.email}
                                    disabled
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-gray-400 text-sm"
                                />
                            </div>

                            {/* Rol */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(["admin", "normal"] as UserRole[]).map((r) => (
                                        <button
                                            key={r}
                                            type="button"
                                            onClick={() => setEditRole(r)}
                                            className={`py-2.5 px-4 rounded-xl text-sm font-medium border transition-all ${editRole === r
                                                ? "bg-primary-50 border-primary-300 text-primary-700"
                                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                                }`}
                                        >
                                            {r === "admin" ? "🔑 Admin" : "👤 Normal"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* PIN de Admin */}
                            {editRole === "admin" && (
                                <div className="animate-fade-in">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        PIN de Modificación
                                        <span className="ml-1 text-xs text-gray-400">(dejar vacío para no cambiar)</span>
                                    </label>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        value={editPin}
                                        onChange={(e) => setEditPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-900 text-sm focus:border-primary-400 transition-colors tracking-widest"
                                        placeholder="Nuevo PIN (4-8 dígitos)"
                                        maxLength={8}
                                    />
                                </div>
                            )}

                            {/* Estado */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["activo", "inactivo", "suspendido"] as UserStatus[]).map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => setEditStatus(s)}
                                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${editStatus === s
                                                ? `${STATUS_COLORS[s]} shadow-sm`
                                                : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                                                }`}
                                        >
                                            {STATUS_LABELS[s]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setEditingUser(null)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleEdit}
                                disabled={editLoading}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-medium hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {editLoading ? (
                                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Guardando...</>
                                ) : "Guardar Cambios"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
