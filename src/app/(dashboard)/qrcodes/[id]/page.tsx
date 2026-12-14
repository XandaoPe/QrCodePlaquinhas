"use client";
import { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import QrCard from "@/components/QrCard";
import UrlLinker from "@/components/UrlLinker";

type QrItem = {
    _id: string;
    code: string;
    companyName?: string;
    phone?: string;
    targetUrl?: string;
    active: boolean;
    scans: number;
    printedLayout?: string; // Novo campo
};

function EditQrForm() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [item, setItem] = useState<QrItem | null>(null);
    const [form, setForm] = useState({ companyName: "", phone: "", targetUrl: "" });
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState("");
    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetch(`/api/qrcodes/${id}`).then(async (r) => {
            if (r.status === 401) { router.push("/login"); return; }
            const data = await r.json();
            setItem(data);
            setForm({
                companyName: data.companyName || "",
                phone: data.phone || "",
                targetUrl: data.targetUrl || "",
            });
        });
    }, [id, router]);

    async function save(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setMsg("");
        const res = await fetch(`/api/qrcodes/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(form),
        });
        setSaving(false);
        const data = await res.json();
        if (!res.ok) {
            setMsg(data.error || "Erro ao salvar ❌");
            return;
        }
        setMsg("Salvo ✅");
        setItem(data);

        // Redireciona automaticamente para a lista após salvar
        setTimeout(() => {
            router.push("/qrcodes");
            router.refresh();
        }, 600);
    }

    async function downloadCardPng() {
        if (!cardRef.current) return;
        const dataUrl = await toPng(cardRef.current, { pixelRatio: 3 });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `qr-${item?.code}.png`;
        a.click();
    }

    async function downloadCardPdf() {
        if (!cardRef.current) return;
        const dataUrl = await toPng(cardRef.current, { pixelRatio: 3 });
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const pageW = pdf.internal.pageSize.getWidth();
        const img = new Image();
        img.src = dataUrl;
        await new Promise((r) => (img.onload = r));
        const ratio = img.height / img.width;
        const w = 100;
        const h = w * ratio;
        pdf.addImage(dataUrl, "PNG", (pageW - w) / 2, 30, w, h);
        pdf.save(`qr-${item?.code}.pdf`);
    }

    if (!item) return <p className="p-6 text-zinc-400">Carregando...</p>;

    const linked = !!item.targetUrl;

    return (
        <div className="max-w-5xl mx-auto p-6 grid md:grid-cols-2 gap-6">
            <div>
                <button onClick={() => router.push("/qrcodes")} className="text-sm text-zinc-500 mb-4 hover:text-zinc-300">
                    ← Voltar
                </button>
                <h1 className="text-2xl font-bold mb-1">QR {item.code}</h1>
                <p className="text-sm text-zinc-500 mb-6">{item.scans} scans</p>

                <form onSubmit={save} className="bg-[#121214] border border-zinc-800/60 p-6 rounded-xl shadow space-y-4">
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Nome da empresa</label>
                        <input
                            value={form.companyName}
                            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Telefone (Visível no Cartão)</label>
                        <input
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                    </div>

                    <div className="pt-2">
                        <UrlLinker
                            value={form.targetUrl}
                            onChange={(val) => setForm({ ...form, targetUrl: val })}
                        />
                    </div>

                    <button
                        disabled={saving}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded disabled:opacity-50 mt-4"
                    >
                        {saving ? "Salvando..." : linked ? "Salvar alterações" : "Vincular URL"}
                    </button>
                    {msg && <p className="text-sm text-center text-zinc-300">{msg}</p>}
                </form>
            </div>

            <div>
                <p className="text-sm text-zinc-500 mb-2">Prévia do cartão</p>
                <QrCard
                    ref={cardRef}
                    id={item._id}
                    code={item.code}
                    companyName={form.companyName}
                    phone={form.phone}
                    printedLayout={item.printedLayout} // Nova prop
                />
                <div className="flex gap-2 mt-4">
                    <button onClick={downloadCardPng} className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-2 rounded text-sm">
                        ⬇ Baixar PNG
                    </button>
                    <button onClick={downloadCardPdf} className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-2 rounded text-sm">
                        ⬇ Baixar PDF (A4)
                    </button>
                </div>
                <p className="text-xs text-zinc-500 mt-4 text-center break-all">
                    Aponte para: <code>/r/{item.code}</code>
                </p>
            </div>
        </div>
    );
}

export default function EditQrPage() {
    return (
        <Suspense fallback={<div className="p-8 text-zinc-400">Carregando editor...</div>}>
            <EditQrForm />
        </Suspense>
    );
}