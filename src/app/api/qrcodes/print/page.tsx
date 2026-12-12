"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import QrCard from "@/components/QrCard";

type QrItem = {
    _id: string;
    code: string;
    companyName?: string;
    phone?: string;
    targetUrl?: string;
};

export default function PrintPage() {
    const params = useSearchParams();
    const ids = (params.get("ids") || "").split(",").filter(Boolean);
    const [items, setItems] = useState<QrItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (ids.length === 0) { setLoading(false); return; }
        fetch("/api/qrcodes")
            .then((r) => {
                if (r.status === 401) { window.location.href = "/login"; return [] as QrItem[]; }
                return r.json();
            })
            .then((all: QrItem[]) => {
                const map = new Map(all.map((x) => [x._id, x]));
                const ordered = ids.map((id) => map.get(id)).filter(Boolean) as QrItem[];
                setItems(ordered);
                setLoading(false);
            });
    }, [params]);

    return (
        <div className="min-h-screen bg-white text-black">
            {/* Toolbar (não imprime) */}
            <div className="print:hidden bg-[#09090b] text-zinc-100 p-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <Link href="/qrcodes" className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </Link>
                    <span className="text-sm">
                        {loading ? "Carregando..." : `${items.length} QR(s) selecionado(s)`}
                    </span>
                </div>
                <button
                    onClick={() => window.print()}
                    disabled={loading || items.length === 0}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
                >
                    <Printer size={16} /> Imprimir
                </button>
            </div>

            {/* Área imprimível: grade 3x4 = 12 por A4 */}
            <div className="qr-grid p-4">
                {items.map((it) => (
                    <div key={it._id} className="qr-cell">
                        <QrCard
                            id={it._id}
                            code={it.code}
                            companyName={it.companyName}
                            phone={it.phone}
                            compact
                        />
                    </div>
                ))}
            </div>

            <style jsx global>{`
                @media print {
                    @page { size: A4 portrait; margin: 10mm; }
                    body { background: #fff !important; }
                    .qr-grid {
                        display: grid !important;
                        grid-template-columns: repeat(3, 1fr) !important;
                        gap: 6mm !important;
                        padding: 0 !important;
                    }
                    .qr-cell { break-inside: avoid; page-break-inside: avoid; }
                    .qr-card {
                        border: 1px dashed #999 !important;
                        box-shadow: none !important;
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }
                }
                @media screen {
                    .qr-grid {
                        display: grid;
                        grid-template-columns: repeat(4, 1fr);
                        gap: 12px;
                        max-width: 1200px;
                        margin: 0 auto;
                    }
                }
            `}</style>
        </div>
    );
}