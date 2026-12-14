"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, FileDown, Image as ImageIcon, Loader2, CheckSquare } from "lucide-react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import ExportLayoutA4, { QrExportItem } from "@/components/ExportLayoutA4";

type QrItem = {
    _id: string;
    code: string;
    companyName?: string;
    phone?: string;
    targetUrl?: string;
    printedLayout?: string;
};

type FilterType = "all" | "printed" | "unprinted";

const LAYOUTS: { id: "google" | "instagram" | "facebook" | "whatsapp"; label: string }[] = [
    { id: "google", label: "Google (Avaliações)" },
    { id: "instagram", label: "Instagram" },
    { id: "facebook", label: "Facebook" },
    { id: "whatsapp", label: "WhatsApp" },
];

export default function ExportPage() {
    const [items, setItems] = useState<QrItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [layout, setLayout] = useState<"google" | "instagram" | "facebook" | "whatsapp">("whatsapp");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [exporting, setExporting] = useState(false);

    // Novo filtro: default é "unprinted" (livres / não impressas)
    const [filter, setFilter] = useState<FilterType>("unprinted");

    const sheetRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetch("/api/qrcodes")
            .then((r) => {
                if (r.status === 401) { window.location.href = "/login"; return []; }
                return r.json();
            })
            .then((data) => {
                setItems(data);
                setLoading(false);
            });
    }, []);

    function toggleSelect(id: string) {
        setSelectedIds((prev) => {
            if (prev.includes(id)) return prev.filter((x) => x !== id);
            if (prev.length >= 4) {
                alert("Você só pode selecionar 4 QR Codes por folha A4.");
                return prev;
            }
            return [...prev, id];
        });
    }

    const selectedItems: QrExportItem[] = selectedIds
        .map((id) => items.find((i) => i._id === id))
        .filter(Boolean)
        .map((i) => ({ _id: i!._id, code: i!.code }));

    // Filtra a lista de acordo com a aba selecionada
    const filteredItems = items.filter((it) => {
        if (filter === "all") return true;
        if (filter === "printed") return !!it.printedLayout;
        return !it.printedLayout;
    });

    async function markAsPrinted() {
        try {
            await fetch("/api/qrcodes/mark-printed", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: selectedIds, layout }),
            });
            setItems((prev) =>
                prev.map((it) =>
                    selectedIds.includes(it._id) ? { ...it, printedLayout: layout } : it
                )
            );
        } catch (e) {
            console.error("Erro ao marcar como impresso:", e);
        }
    }

    async function handleExportPdf() {
        if (!sheetRef.current || selectedItems.length === 0) return;
        setExporting(true);
        try {
            const dataUrl = await toPng(sheetRef.current, { pixelRatio: 3 });
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297);
            pdf.save(`lote-${layout}.pdf`);
            await markAsPrinted();
        } catch (e) {
            console.error("Erro ao gerar PDF:", e);
        } finally {
            setExporting(false);
        }
    }

    async function handleExportPng() {
        if (!sheetRef.current || selectedItems.length === 0) return;
        setExporting(true);
        try {
            const dataUrl = await toPng(sheetRef.current, { pixelRatio: 3 });
            const a = document.createElement("a");
            a.href = dataUrl;
            a.download = `lote-${layout}.png`;
            a.click();
            await markAsPrinted();
        } catch (e) {
            console.error("Erro ao gerar PNG:", e);
        } finally {
            setExporting(false);
        }
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                <header className="flex items-center gap-3 mb-6">
                    <Link href="/qrcodes" className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white">Exportar Folha A4 (4 Plaquinhas A6)</h1>
                        <p className="text-sm text-zinc-400">Escolha o layout e até 4 QR Codes para gerar a folha pronta para impressão.</p>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Coluna esquerda: Configurações e Seleção */}
                    <div className="space-y-4">
                        <div className="bg-[#121214] border border-zinc-800 rounded-2xl p-5 space-y-3">
                            <label className="block text-sm font-medium text-zinc-300">Layout da Plaquinha</label>
                            <select
                                value={layout}
                                onChange={(e) => setLayout(e.target.value as any)}
                                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            >
                                {LAYOUTS.map((l) => (
                                    <option key={l.id} value={l.id}>{l.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro de QRs */}
                        <div className="flex items-center gap-2 bg-[#121214] border border-zinc-800 rounded-xl px-3 py-2 w-fit">
                            {(["unprinted", "printed", "all"] as FilterType[]).map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    onClick={() => setFilter(f)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f
                                            ? "bg-indigo-600 text-white"
                                            : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                                        }`}
                                >
                                    {f === "all" ? "Todas" : f === "printed" ? "Impressas" : "Não impressas"}
                                </button>
                            ))}
                        </div>

                        <div className="bg-[#121214] border border-zinc-800 rounded-2xl p-5">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                                    <CheckSquare size={16} className="text-indigo-400" />
                                    Selecione 4 QRs ({selectedIds.length}/4)
                                </span>
                                {selectedIds.length > 0 && (
                                    <button
                                        onClick={() => setSelectedIds([])}
                                        className="text-xs text-zinc-400 hover:text-zinc-200"
                                    >
                                        Limpar seleção
                                    </button>
                                )}
                            </div>

                            {loading ? (
                                <p className="text-sm text-zinc-500">Carregando QRs...</p>
                            ) : filteredItems.length === 0 ? (
                                <p className="text-sm text-zinc-500">Nenhum QR encontrado neste filtro.</p>
                            ) : (
                                <div className="max-h-[360px] overflow-y-auto space-y-1.5 pr-1">
                                    {filteredItems.map((it) => {
                                        const isSelected = selectedIds.includes(it._id);
                                        return (
                                            <button
                                                key={it._id}
                                                type="button"
                                                onClick={() => toggleSelect(it._id)}
                                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left text-sm transition-colors ${isSelected
                                                        ? "bg-indigo-600/20 border-indigo-500/60 text-white"
                                                        : "bg-[#09090b] border-zinc-800 text-zinc-300 hover:border-zinc-700"
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-semibold">{it.code}</span>
                                                    {it.printedLayout && (
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 capitalize">
                                                            {it.printedLayout}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-zinc-400 truncate max-w-[50%]">
                                                    {it.companyName || "Sem empresa"}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={handleExportPdf}
                                disabled={exporting || selectedItems.length === 0}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
                            >
                                {exporting ? <Loader2 className="animate-spin" size={18} /> : <FileDown size={18} />}
                                Baixar PDF (A4)
                            </button>
                            <button
                                onClick={handleExportPng}
                                disabled={exporting || selectedItems.length === 0}
                                className="flex-1 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
                            >
                                {exporting ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />}
                                Baixar PNG (A4)
                            </button>
                        </div>
                    </div>

                    {/* Coluna direita: Prévia da Folha A4 */}
                    <div className="bg-[#121214] border border-zinc-800 rounded-2xl p-5 flex flex-col items-center">
                        <p className="text-sm text-zinc-400 mb-3">Prévia da Folha A4</p>
                        <div className="w-full overflow-auto flex justify-center">
                            <div style={{ transform: "scale(0.42)", transformOrigin: "top center", width: "210mm", height: "297mm", flexShrink: 0 }}>
                                <div ref={sheetRef}>
                                    <ExportLayoutA4 layout={layout} items={selectedItems} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}