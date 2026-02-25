"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import HivalLogo from "@/components/HivalLogo";

export default function LoginPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        await new Promise((resolve) => setTimeout(resolve, 500));

        const success = login(username, password);
        if (success) {
            router.push("/dashboard");
        } else {
            setError("Credenciales incorrectas. Intenta de nuevo.");
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-accent-950 to-black relative overflow-hidden">
            {/* Decoraciones de fondo */}
            <div className="absolute top-1/4 -left-20 w-80 h-80 bg-primary-600/15 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-primary-500/10 rounded-full blur-3xl" />

            <div className="w-full max-w-md mx-4 animate-fade-in">
                {/* Logo HIVAL */}
                <div className="text-center mb-8">
                    <div className="mx-auto mb-4 flex justify-center">
                        <HivalLogo size={80} color="#ffffff" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-1">
                        HIVAL
                    </h1>
                    <p className="text-neutral-400 text-sm">
                        Panel Administrativo — Estación de Servicio
                    </p>
                </div>

                {/* Formulario */}
                <form
                    onSubmit={handleSubmit}
                    className="bg-white/5 backdrop-blur-xl rounded-2xl p-8 border border-white/10 shadow-2xl"
                >
                    <h2 className="text-xl font-semibold text-white mb-6">
                        Iniciar Sesión
                    </h2>

                    {/* Mensaje de error */}
                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-sm flex items-center gap-2 animate-fade-in">
                            <svg
                                className="w-5 h-5 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            {error}
                        </div>
                    )}

                    {/* Campo Usuario */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Usuario
                        </label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:border-primary-500 focus:ring-0 transition-colors"
                            placeholder="Ingresa tu usuario"
                            required
                            autoComplete="username"
                        />
                    </div>

                    {/* Campo Contraseña */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Contraseña
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:border-primary-500 focus:ring-0 transition-colors"
                            placeholder="Ingresa tu contraseña"
                            required
                            autoComplete="current-password"
                        />
                    </div>

                    {/* Botón Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-primary-700 to-primary-600 text-white font-semibold shadow-lg shadow-primary-600/30 hover:shadow-xl hover:shadow-primary-500/40 hover:from-primary-600 hover:to-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Verificando...
                            </>
                        ) : (
                            "Iniciar Sesión"
                        )}
                    </button>
                </form>

                <p className="text-center text-neutral-600 text-xs mt-6">
                    © 2026 HIVAL. Todos los derechos reservados.
                </p>
            </div>
        </div>
    );
}
