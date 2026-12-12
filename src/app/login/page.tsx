"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QrCode, Lock, Loader2 } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }), // Envia só a senha
            });

            if (!res.ok) {
                const d = await res.json();
                setError(d.error || "Senha inválida");
                setLoading(false);
                setPassword(""); // Limpa a senha se errar
                return;
            }

            router.push("/dashboard");
            router.refresh();
        } catch (err) {
            setError("Erro de conexão com o servidor");
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#09090b] p-4 text-zinc-100 selection:bg-indigo-500/30">
            <div className="w-full max-w-[400px]">

                <div className="flex flex-col items-center mb-8">
                    <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-3.5 rounded-2xl mb-5 shadow-lg shadow-indigo-500/20">
                        <QrCode size={36} className="text-white" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-white">Acesso Restrito</h1>
                    <p className="text-sm text-zinc-400 mt-1.5">Digite sua senha para acessar o painel</p>
                </div>

                <form onSubmit={submit} className="bg-[#121214] border border-zinc-800/60 p-8 rounded-2xl shadow-2xl space-y-6">

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-zinc-300">Senha do Administrador</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <Lock size={18} className="text-zinc-500" />
                            </div>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-[#09090b] border border-zinc-800 text-zinc-100 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder:text-zinc-600"
                                autoFocus // Já foca no campo de senha ao abrir a tela
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3.5 rounded-xl text-center flex items-center justify-center gap-2">
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    <button
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/20 mt-2"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                Verificando...
                            </>
                        ) : (
                            "Desbloquear Painel"
                        )}
                    </button>
                </form>

                <p className="text-center text-sm text-zinc-400 mt-6">
                    Logado como: <strong>moveis.carvalho@hotmail.com</strong>
                </p>

                <p className="text-center text-xs text-zinc-600 mt-10">
                    &copy; QR Redirect System.
                </p>
            </div>
        </div>
    );
}