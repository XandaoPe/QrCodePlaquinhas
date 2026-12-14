"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Layers, Loader2, CheckCircle2 } from "lucide-react";

export default function NewBatchPage() {
    const router = useRouter();
    const [quantity, setQuantity] = useState(4);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess(false);

        try {
            const res = await fetch("/api/qrcodes/batch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quantity }),
            });

            if (!res.ok) {
                const d = await res.json();
                setError(d.error || "Erro ao gerar");
                setLoading(false);
                return;
            }

            // Sucesso! Mostra feedback rápido e redireciona para o Dashboard
            setSuccess(true);
            router.refresh();

            setTimeout(() => {
                router.push("/dashboard");
            }, 800);

        } catch (err) {
            setError("Erro de conexão com o servidor");
            setLoading(false);
        }
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                    <Link href="/qrcodes" className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </Link>
                    <Layers size={22} className="text-indigo-500" />
                    <h1 className="text-xl font-semibold">Gerar QRs em lote</h1>
                </div>

                <form onSubmit={submit} className="bg-[#121214] border border-zinc-800/60 rounded-2xl p-6 space-y-5">
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Quantidade</label>
                        <input
                            type="number"
                            min={1}
                            max={500}
                            value={quantity}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            required
                            disabled={loading || success}
                        />
                        <p className="text-xs text-zinc-500 mt-1">
                            Os códigos serão gerados sequencialmente (respeitando o prefixo das Configurações).
                        </p>
                    </div>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                            ⚠️ {error}
                        </div>
                    )}

                    {success && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm p-3 rounded-xl flex items-center gap-2 justify-center">
                            <CheckCircle2 size={18} />
                            Lote gerado com sucesso! Redirecionando...
                        </div>
                    )}

                    <button
                        disabled={loading || success}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" /> Gerando...
                            </>
                        ) : success ? (
                            <>
                                <CheckCircle2 size={16} /> Redirecionando...
                            </>
                        ) : (
                            "Gerar"
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}