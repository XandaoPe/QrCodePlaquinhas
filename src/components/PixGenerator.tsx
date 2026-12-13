"use client";

import { useState, useRef, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { Download, Send, Loader2, Camera, X, ScanLine } from "lucide-react";

export default function PixGenerator() {
    const [pixCode, setPixCode] = useState("");
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);

    // Estados do Scanner
    const [isScanning, setIsScanning] = useState(false);
    const scannerRef = useRef<any>(null);
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return () => {
            if (scannerRef.current) {
                scannerRef.current.stop().catch(console.error);
            }
        };
    }, []);

    const startScanner = async () => {
        try {
            const { Html5Qrcode } = await import("html5-qrcode");

            const element = document.getElementById("pix-reader");
            if (!element) return;

            const html5QrCode = new Html5Qrcode("pix-reader");
            scannerRef.current = html5QrCode;

            await html5QrCode.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 250, height: 250 } },
                (decodedText) => {
                    if (decodedText.startsWith("000201")) {
                        setPixCode(decodedText);
                        stopScanner();
                    }
                },
                (error) => { }
            );
        } catch (err) {
            console.error("Erro ao iniciar câmera:", err);
            alert("Não foi possível acessar a câmera. Verifique as permissões do seu navegador.");
            setIsScanning(false);
        }
    };

    const stopScanner = () => {
        if (scannerRef.current) {
            scannerRef.current.stop().then(() => {
                scannerRef.current.clear();
                scannerRef.current = null;
                setIsScanning(false);
            }).catch((err: any) => {
                console.error(err);
                setIsScanning(false);
            });
        } else {
            setIsScanning(false);
        }
    };

    async function generatePdf() {
        if (!printRef.current || !pixCode) return;
        setLoading(true);
        try {
            const dataUrl = await toPng(printRef.current, { pixelRatio: 3 });
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const img = new Image();
            img.src = dataUrl;
            await new Promise((r) => (img.onload = r));
            const ratio = img.height / img.width;
            const w = 150;
            const h = w * ratio;
            pdf.addImage(dataUrl, "PNG", (pageW - w) / 2, (pageH - h) / 2, w, h);
            pdf.save(`pix-${phone || "cliente"}.pdf`);
        } catch (error) {
            console.error("Erro ao gerar PDF", error);
        } finally {
            setLoading(false);
        }
    }

    async function sharePngToWhatsApp() {
        if (!printRef.current || !pixCode) return;
        setLoading(true);

        try {
            const dataUrl = await toPng(printRef.current, { pixelRatio: 3 });
            const blob = await (await fetch(dataUrl)).blob();
            const file = new File([blob], `pix-${phone || "cliente"}.png`, { type: "image/png" });

            const textMessage = "Olá! Segue o QR Code para pagamento via Pix.";

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: 'Pagamento via Pix',
                    text: textMessage,
                });
            } else {
                const a = document.createElement("a");
                a.href = dataUrl;
                a.download = `pix-${phone || "cliente"}.png`;
                a.click();

                const cleanPhone = phone.replace(/\D/g, "");
                const url = cleanPhone
                    ? `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(textMessage + " (Anexe a imagem que foi baixada)")}`
                    : `https://wa.me/?text=${encodeURIComponent(textMessage + " (Anexe a imagem que foi baixada)")}`;
                window.open(url, "_blank");
            }
        } catch (error) {
            console.error("Erro ao compartilhar", error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <div className="flex flex-col md:flex-row gap-8 max-w-5xl mx-auto p-6">
                <div className="flex-1 bg-[#121214] border border-zinc-800 rounded-2xl p-6 space-y-4">
                    <h2 className="text-xl font-bold text-white mb-4">Gerador de Cartão Pix Duplo</h2>

                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Código Pix (Copia e Cola)</label>
                        <div className="relative">
                            <textarea
                                value={pixCode}
                                onChange={(e) => setPixCode(e.target.value)}
                                placeholder="Cole aqui o código que começa com 000201..."
                                className="w-full h-24 bg-[#09090b] border border-zinc-800 rounded-xl p-3 pr-12 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                            <button
                                onClick={() => {
                                    setIsScanning(true);
                                    setTimeout(() => startScanner(), 400);
                                }}
                                title="Escanear QR Code do Banco"
                                className="absolute top-2 right-2 p-2 bg-zinc-800 hover:bg-zinc-700 text-indigo-400 rounded-lg transition-colors"
                            >
                                <Camera size={18} />
                            </button>
                        </div>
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

                    <div className="pt-4 flex flex-col gap-3">
                        <button
                            onClick={sharePngToWhatsApp}
                            disabled={loading || !pixCode}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-lg shadow-emerald-600/20"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                            Enviar Imagem no WhatsApp
                        </button>

                        <button
                            onClick={generatePdf}
                            disabled={loading || !pixCode}
                            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Baixar PDF (A4)
                        </button>
                    </div>
                </div>

                {/* Área de Prévia */}
                <div className="flex-1 flex justify-center">
                    <div
                        ref={printRef}
                        className="relative w-[400px] h-[400px] bg-white rounded-xl overflow-hidden shadow-2xl flex items-center justify-center"
                    >
                        {/* Imagem de Fundo (Plaquinha) */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/pix-bg.png"
                            alt="Fundo Pix"
                            className="absolute inset-0 w-full h-full object-cover"
                        />

                        {/* Se tiver o código Pix, renderiza os dois QRs lado a lado */}
                        {pixCode && (
                            <div className="absolute bottom-[10%] w-full flex justify-between px-[12%]">
                                {/* QR Code Esquerdo */}
                                <div className="bg-white p-2 rounded-lg shadow-lg">
                                    <QRCodeCanvas
                                        value={pixCode}
                                        size={110}
                                        level="H"
                                    />
                                </div>

                                {/* QR Code Direito */}
                                <div className="bg-white p-2 rounded-lg shadow-lg">
                                    <QRCodeCanvas
                                        value={pixCode}
                                        size={110}
                                        level="H"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal do Scanner */}
            {isScanning && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-[#121214] border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl">
                        <div className="flex justify-between items-center p-4 border-b border-zinc-800">
                            <h3 className="text-white font-semibold flex items-center gap-2">
                                <ScanLine size={18} className="text-indigo-500" /> Ler QR do Banco
                            </h3>
                            <button onClick={stopScanner} className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="relative aspect-square bg-black w-full">
                            <div id="pix-reader" className="w-full h-full"></div>
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-48 h-48 border-2 border-indigo-500 rounded-lg opacity-50"></div>
                            </div>
                        </div>

                        <div className="p-4 text-center">
                            <p className="text-xs text-zinc-400">
                                Aponte a câmera para o QR Code gerado pelo aplicativo do banco.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}