"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import HivalLogo from "@/components/HivalLogo";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Estado para el modal de recuperar contraseña
    const [showReset, setShowReset] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [resetStatus, setResetStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        const result = await login(email, password);
        if (result.success) {
            router.push("/dashboard");
        } else {
            setError(result.error ?? "Correo o contraseña incorrectos. Intenta de nuevo.");
            setLoading(false);
        }
    };

    const handlePasswordReset = async (e: FormEvent) => {
        e.preventDefault();
        setResetStatus("loading");
        try {
            await sendPasswordResetEmail(auth, resetEmail);
            setResetStatus("sent");
        } catch {
            setResetStatus("error");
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

                    {/* Campo Email */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Correo electrónico
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:border-primary-500 focus:ring-0 transition-colors"
                            placeholder="Ingresa tu correo"
                            required
                            autoComplete="email"
                        />
                    </div>

                    {/* Campo Contraseña */}
                    <div className="mb-2">
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Contraseña
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-3 pr-12 rounded-xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:border-primary-500 focus:ring-0 transition-colors"
                                placeholder="Ingresa tu contraseña"
                                required
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors p-1"
                                tabIndex={-1}
                                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                            >
                                {showPassword ? (
                                    /* Ojo tachado */
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                    </svg>
                                ) : (
                                    /* Ojo abierto */
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Enlace recuperar contraseña */}
                    <div className="mb-6 flex justify-end">
                        <button
                            type="button"
                            onClick={() => { setShowReset(true); setResetEmail(email); setResetStatus("idle"); }}
                            className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
                        >
                            ¿Olvidaste tu contraseña?
                        </button>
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

            {/* Modal recuperar contraseña */}
            {showReset && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
                    <div className="bg-neutral-900 border border-white/10 rounded-2xl p-8 w-full max-w-sm mx-4 shadow-2xl">
                        {resetStatus === "sent" ? (
                            <div className="text-center">
                                <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-7 h-7 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <h3 className="text-white font-semibold text-lg mb-2">Correo enviado</h3>
                                <p className="text-neutral-400 text-sm mb-6">
                                    Revisa tu bandeja de entrada de <span className="text-white font-medium">{resetEmail}</span> y sigue las instrucciones para restablecer tu contraseña.
                                </p>
                                <button
                                    onClick={() => setShowReset(false)}
                                    className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium transition-colors"
                                >
                                    Entendido
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handlePasswordReset}>
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-white font-semibold text-lg">Recuperar contraseña</h3>
                                    <button type="button" onClick={() => setShowReset(false)} className="text-neutral-400 hover:text-white transition-colors">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                                <p className="text-neutral-400 text-sm mb-4">
                                    Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.
                                </p>

                                {resetStatus === "error" && (
                                    <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-sm">
                                        No se pudo enviar el correo. Verifica la dirección e intenta de nuevo.
                                    </div>
                                )}

                                <div className="mb-5">
                                    <label className="block text-sm font-medium text-neutral-300 mb-2">
                                        Correo electrónico
                                    </label>
                                    <input
                                        type="email"
                                        value={resetEmail}
                                        onChange={(e) => setResetEmail(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white placeholder-neutral-500 focus:border-primary-500 focus:ring-0 transition-colors"
                                        placeholder="tu@correo.com"
                                        required
                                        autoFocus
                                    />
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setShowReset(false)}
                                        className="flex-1 py-2.5 rounded-xl border border-white/15 text-neutral-300 hover:bg-white/5 font-medium transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={resetStatus === "loading"}
                                        className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                    >
                                        {resetStatus === "loading" ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Enviando...
                                            </>
                                        ) : (
                                            "Enviar enlace"
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
