"use client";

import { useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { Download, Send, Image as ImageIcon, Loader2 } from "lucide-react";

export default function PixGenerator() {
    const [pixCode, setPixCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [phone, setPhone] = useState(""); // Opcional: para enviar no zap
    const printRef = useRef<HTMLDivElement>(null);

    async function generatePdf() {
        if (!printRef.current || !pixCode) return;
        setLoading(true);

        try {
            // Captura o cartão com a imagem e o QR Code sobreposto
            const dataUrl = await toPng(printRef.current, { pixelRatio: 3 });

            // Cria o PDF em formato A4
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            // Adiciona a imagem centralizada no PDF
            const img = new Image();
            img.src = dataUrl;
            await new Promise((r) => (img.onload = r));
            const ratio = img.height / img.width;

            // Define a largura no PDF (ex: 15cm) e calcula a altura
            const w = 150;
            const h = w * ratio;

            // Centraliza
            const x = (pageW - w) / 2;
            const y = (pageH - h) / 2;

            pdf.addImage(dataUrl, "PNG", x, y, w, h);
            pdf.save(`pix-${phone || "cliente"}.pdf`);
        } catch (error) {
            console.error("Erro ao gerar PDF", error);
        } finally {
            setLoading(false);
        }
    }

    async function sendToWhatsApp() {
        if (!pixCode) return;

        // Gera o PDF primeiro
        await generatePdf();

        // Abre o WhatsApp (Web ou App) com uma mensagem pré-definida
        const cleanPhone = phone.replace(/\D/g, "");
        const text = encodeURIComponent("Olá! Segue em anexo o QR Code para pagamento via Pix.");
        const url = cleanPhone
            ? `https://wa.me/55${cleanPhone}?text=${text}`
            : `https://wa.me/?text=${text}`;

        window.open(url, "_blank");
    }

    return (
        <div className="flex flex-col md:flex-row gap-8 max-w-5xl mx-auto p-6">
            {/* Formulário */}
            <div className="flex-1 bg-[#121214] border border-zinc-800 rounded-2xl p-6 space-y-4">
                <h2 className="text-xl font-bold text-white mb-4">Gerador de Cartão Pix</h2>

                <div>
                    <label className="block text-sm mb-1 text-zinc-300">Código Pix (Copia e Cola)</label>
                    <textarea
                        value={pixCode}
                        onChange={(e) => setPixCode(e.target.value)}
                        placeholder="Cole aqui o código que começa com 000201..."
                        className="w-full h-24 bg-[#09090b] border border-zinc-800 rounded-xl p-3 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                </div>

                <div>
                    <label className="block text-sm mb-1 text-zinc-300">WhatsApp do Cliente (opcional)</label>
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Ex: 11999999999"
                        className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                </div>

                <div className="pt-4 flex gap-3">
                    <button
                        onClick={generatePdf}
                        disabled={loading || !pixCode}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                    >
                        {loading ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                        Baixar PDF
                    </button>

                    <button
                        onClick={sendToWhatsApp}
                        disabled={loading || !pixCode}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                    >
                        {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                        Enviar Zap
                    </button>
                </div>
            </div>

            {/* Prévia da Imagem */}
            <div className="flex-1 flex justify-center">
                <div
                    ref={printRef}
                    className="relative w-[350px] h-[350px] bg-white rounded-xl overflow-hidden shadow-2xl flex items-center justify-center"
                >
                    {/* Imagem de Fundo */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/pix-bg.png"
                        alt="Fundo Pix"
                        className="absolute inset-0 w-full h-full object-cover"
                    />

                    {/* QR Code Sobreposto (Ajuste as posições e tamanhos abaixo) */}
                    {pixCode && (
                        <div className="absolute bottom-[10%] right-[10%] bg-white p-2 rounded-lg shadow-lg">
                            <QRCodeCanvas
                                value={pixCode}
                                size={100}
                                level="H"
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}