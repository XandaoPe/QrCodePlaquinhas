"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, Loader2, Settings } from "lucide-react";

type Settings = { prefix: string; padding: number; lastNumber: number };

export default function SettingsPage() {
    const [s, setS] = useState<Settings | null>(null);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState("");
    const [err, setErr] = useState("");

    useEffect(() => {
        fetch("/api/settings").then(async (r) => {
            if (r.status === 401) { window.location.href = "/login"; return; }
            setS(await r.json());
        });
    }, []);

    async function save(e: React.FormEvent) {
        e.preventDefault();
        if (!s) return;
        setSaving(true);
        setMsg("");
        setErr("");
        const res = await fetch("/api/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(s),
        });
        setSaving(false);
        const data = await res.json();
        if (!res.ok) {
            setErr(data.error || "Erro ao salvar");
            return;
        }
        setS(data);
        setMsg("Configurações salvas ✅");
    }

    if (!s) return <p className="p-6 text-zinc-400">Carregando...</p>;

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 p-6">
            <div className="max-w-xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                    <Link href="/qrcodes" className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </Link>
                    <Settings size={22} className="text-indigo-500" />
                    <h1 className="text-xl font-semibold">Configurações de QR</h1>
                </div>

                <form onSubmit={save} className="bg-[#121214] border border-zinc-800/60 rounded-2xl p-6 space-y-5">
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Prefixo</label>
                        <input
                            value={s.prefix}
                            onChange={(e) => setS({ ...s, prefix: e.target.value })}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            placeholder="Ex: QR-"
                        />
                        <p className="text-xs text-zinc-500 mt-1">Aplicado aos próximos códigos gerados.</p>
                    </div>

                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Dígitos (padding)</label>
                        <input
                            type="number"
                            min={1}
                            max={10}
                            value={s.padding}
                            onChange={(e) => setS({ ...s, padding: Number(e.target.value) })}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                        <p className="text-xs text-zinc-500 mt-1">
                            Ex: padding=4 → {s.prefix}0001
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Último número gerado</label>
                        <input
                            type="number"
                            min={0}
                            value={s.lastNumber}
                            onChange={(e) => setS({ ...s, lastNumber: Number(e.target.value) })}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                        <p className="text-xs text-zinc-500 mt-1">
                            Próximo código será <code>{s.prefix}{String(s.lastNumber + 1).padStart(s.padding, "0")}</code>. Não pode ser menor que o maior código existente.
                        </p>
                    </div>

                    {err && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                            ⚠️ {err}
                        </div>
                    )}
                    {msg && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm p-3 rounded-xl">
                            {msg}
                        </div>
                    )}

                    <button
                        disabled={saving}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {saving ? <><Loader2 size={16} className="animate-spin" /> Salvando...</> : <><Save size={16} /> Salvar</>}
                    </button>
                </form>
            </div>
        </div>
    );
}