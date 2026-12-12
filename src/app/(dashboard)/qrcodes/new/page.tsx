"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Layers, Loader2 } from "lucide-react";

export default function NewBatchPage() {
    const router = useRouter();
    const [quantity, setQuantity] = useState(10);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<{ created: number; first: string; last: string } | null>(null);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setResult(null);

        const res = await fetch("/api/qrcodes/batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity }),
        });

        setLoading(false);

        if (!res.ok) {
            const d = await res.json();
            setError(d.error || "Erro ao gerar");
            return;
        }

        const data = await res.json();
        setResult(data);
        router.refresh();
    }

    return (
        <div className="p-8">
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
                        <input type="number" min={1} max={500} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" required />
                        <p className="text-xs text-zinc-500 mt-1">Os códigos serão gerados sequencialmente (respeitando o prefixo das Configurações).</p>
                    </div>

                    {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">⚠️ {error}</div>}
                    {result && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm p-3 rounded-xl">
                            ✅ Gerados {result.created} códigos: <strong>{result.first}</strong> até <strong>{result.last}</strong>
                            <div className="mt-2">
                                <Link href="/qrcodes" className="underline hover:text-emerald-300">Ir para a lista para vincular e imprimir</Link>
                            </div>
                        </div>
                    )}

                    <button disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading ? <><Loader2 size={16} className="animate-spin" /> Gerando...</> : "Gerar"}
                    </button>
                </form>
            </div>
        </div>
    );
}