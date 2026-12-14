"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ExternalLink, Edit2, Power, Trash2, Loader2, QrCode, Printer, Link2, Camera, FileDown, Search, X } from "lucide-react";

type QrItem = {
    _id: string;
    code: string;
    companyName?: string;
    phone?: string;
    targetUrl?: string;
    active: boolean;
    scans: number;
    printedLayout?: string;
};

type FilterType = "all" | "printed" | "unprinted";

export default function QrListPage() {
    const router = useRouter();
    const [items, setItems] = useState<QrItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [filter, setFilter] = useState<FilterType>("all");
    const [search, setSearch] = useState("");

    async function load() {
        setLoading(true);
        const res = await fetch("/api/qrcodes");
        if (res.status === 401) { router.push("/login"); return; }
        setItems(await res.json());
        setLoading(false);
    }

    useEffect(() => { load(); }, []);

    async function toggleActive(item: QrItem) {
        setActionLoading(item._id);
        await fetch(`/api/qrcodes/${item._id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ active: !item.active }),
        });
        await load();
        setActionLoading(null);
    }

    async function remove(id: string) {
        if (!confirm("Excluir este QR Code?")) return;
        setActionLoading(id);
        await fetch(`/api/qrcodes/${id}`, { method: "DELETE" });
        setSelected((prev) => { const n = new Set(prev); n.delete(id); return n; });
        await load();
        setActionLoading(null);
    }

    function toggleSelect(id: string) {
        setSelected((prev) => {
            const n = new Set(prev);
            n.has(id) ? n.delete(id) : n.add(id);
            return n;
        });
    }

    function selectAll() {
        setSelected(new Set(filteredItems.map((i) => i._id)));
    }
    function clearSelection() {
        setSelected(new Set());
    }

    function printSelected() {
        if (selected.size === 0) return;
        const ids = Array.from(selected).join(",");
        router.push(`/qrcodes/print?ids=${ids}`);
    }

    // Filtra por aba e depois pela busca dinâmica em todos os campos
    const filteredItems = items
        .filter((it) => {
            if (filter === "all") return true;
            if (filter === "printed") return !!it.printedLayout;
            return !it.printedLayout;
        })
        .filter((it) => {
            const q = search.trim().toLowerCase();
            if (!q) return true;
            const haystack = [
                it.code,
                it.companyName || "",
                it.phone || "",
                it.targetUrl || "",
                it.printedLayout || "",
                it.active ? "ativo" : "inativo",
                it.targetUrl ? "com url vinculado" : "sem url livre",
            ]
                .join(" ")
                .toLowerCase();
            return haystack.includes(q);
        })
        .sort((a, b) =>
            b.code.localeCompare(a.code, undefined, { numeric: true, sensitivity: "base" })
        );

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                <header className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Meus QR Codes</h1>
                        <p className="text-sm text-zinc-400">Gerencie os códigos gerados e seus destinos.</p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <Link href="/qrcodes/scan" className="bg-[#121214] border border-zinc-800 hover:bg-zinc-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
                            <Camera size={16} /> Escanear
                        </Link>
                        <Link href="/qrcodes/export" className="bg-[#121214] border border-zinc-800 hover:bg-zinc-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
                            <FileDown size={16} /> Exportar A4
                        </Link>
                        <Link href="/qrcodes/new" className="bg-white text-black hover:bg-zinc-200 px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors shadow-sm">
                            <Plus size={16} /> Gerar Lote
                        </Link>
                    </div>
                </header>

                {/* Barra de Pesquisa + Filtros */}
                <div className="flex flex-col md:flex-row md:items-center gap-3 mb-5">
                    <div className="relative flex-1 max-w-md">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={16} className="text-zinc-500" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar por código, empresa, telefone, URL..."
                            className="w-full bg-[#121214] border border-zinc-800 rounded-xl pl-9 pr-9 py-2.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder:text-zinc-600"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 bg-[#121214] border border-zinc-800/60 rounded-xl px-4 py-2 w-fit">
                        {(["all", "printed", "unprinted"] as FilterType[]).map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === f
                                        ? "bg-indigo-600 text-white"
                                        : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                                    }`}
                            >
                                {f === "all" ? "Todas" : f === "printed" ? "Impressas" : "Não impressas"}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-center justify-between mb-5 bg-[#121214] border border-zinc-800/60 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3 text-sm">
                        <span className="text-zinc-400">
                            {selected.size > 0 ? `${selected.size} selecionado(s)` : `${filteredItems.length} QR(s) no total`}
                        </span>
                        <button onClick={selectAll} className="text-indigo-400 hover:text-indigo-300">Selecionar todos</button>
                        {selected.size > 0 && (
                            <button onClick={clearSelection} className="text-zinc-500 hover:text-zinc-300">Limpar</button>
                        )}
                    </div>
                    <button
                        onClick={printSelected}
                        disabled={selected.size === 0}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                    >
                        <Printer size={16} /> Imprimir selecionados(apenas qrCodes)
                    </button>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
                        <Loader2 className="animate-spin mb-4" size={32} />
                        <p>Carregando seus códigos...</p>
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="text-center py-20 border border-zinc-800 border-dashed rounded-2xl bg-[#121214]/50">
                        <QrCode size={48} className="mx-auto text-zinc-600 mb-4" />
                        <h3 className="text-lg font-medium text-zinc-300">Nenhum QR Code encontrado</h3>
                        <p className="text-sm text-zinc-500 mb-6 mt-1">
                            {search ? "Nenhum resultado para a busca." : "Tente mudar o filtro ou gere um novo lote."}
                        </p>
                        <Link href="/qrcodes/new" className="inline-flex bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
                            Gerar lote
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredItems.map((it) => {
                            const linked = !!it.targetUrl;
                            const isSel = selected.has(it._id);
                            return (
                                <div key={it._id} className={`bg-[#121214] border rounded-2xl p-5 transition-colors group relative overflow-hidden shadow-lg ${isSel ? "border-indigo-500/60" : "border-zinc-800/80 hover:border-zinc-700"}`}>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-2">
                                            <input type="checkbox" checked={isSel} onChange={() => toggleSelect(it._id)} className="w-4 h-4 accent-indigo-500 cursor-pointer" />
                                            <div className="font-mono text-lg font-bold text-zinc-200 bg-zinc-800/50 px-2.5 py-1 rounded-md">{it.code}</div>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${!linked ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : it.active ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"}`}>
                                            {!linked ? "Sem URL" : it.active ? "Ativo" : "Inativo"}
                                        </span>
                                    </div>

                                    <div className="mb-6 space-y-1.5 min-h-[3.5rem]">
                                        <h3 className="font-medium text-zinc-100 truncate">{it.companyName || <span className="text-zinc-500 italic">Sem empresa</span>}</h3>
                                        {it.phone && <p className="text-sm text-zinc-400">{it.phone}</p>}
                                        {it.targetUrl && (
                                            <a href={it.targetUrl} target="_blank" rel="noreferrer" className="text-sm text-indigo-400 hover:text-indigo-300 truncate flex items-center gap-1.5 transition-colors w-fit">
                                                <ExternalLink size={14} /> {it.targetUrl.replace(/^https?:\/\//, "")}
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between text-sm mb-5 bg-[#09090b] rounded-lg p-2.5 border border-zinc-800/50">
                                        <span className="text-zinc-500">Escaneamentos</span>
                                        <span className="font-medium text-zinc-200">{it.scans}</span>
                                    </div>

                                    {it.printedLayout && (
                                        <div className="mb-4 text-xs text-zinc-400 bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                                            <span>Placa impressa:</span>
                                            <span className="font-semibold text-indigo-400 capitalize">{it.printedLayout}</span>
                                        </div>
                                    )}

                                    <div className="flex items-center gap-2 pt-4 border-t border-zinc-800/60">
                                        <Link href={`/qrcodes/${it._id}`} className={`flex-1 text-white text-sm py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${linked ? "bg-zinc-800 hover:bg-zinc-700" : "bg-indigo-600 hover:bg-indigo-500"}`}>
                                            {linked ? <><Edit2 size={14} /> Editar</> : <><Link2 size={14} /> Vincular</>}
                                        </Link>
                                        <button onClick={() => toggleActive(it)} disabled={actionLoading === it._id} className={`p-2 rounded-lg border transition-colors disabled:opacity-50 ${it.active ? "border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white" : "border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-400"}`} title={it.active ? "Desativar" : "Ativar"}>
                                            <Power size={16} />
                                        </button>
                                        <button onClick={() => remove(it._id)} disabled={actionLoading === it._id} className="p-2 rounded-lg border border-zinc-800 hover:bg-red-500/10 hover:border-red-500/30 text-zinc-400 hover:text-red-400 transition-colors disabled:opacity-50" title="Excluir">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}