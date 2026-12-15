"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, QrCode, Loader2 } from "lucide-react";

export default function ScanQrPage() {
    const router = useRouter();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [isScanning, setIsScanning] = useState(true);
    const scannerRef = useRef<any>(null);
    const isMountedRef = useRef(true);
    const hasScannedRef = useRef(false);
    const isNavigatingAwayRef = useRef(false);

    const stopCameraCompletely = async () => {
        const scanner = scannerRef.current;
        scannerRef.current = null;

        if (scanner) {
            try {
                if (typeof scanner.isScanning === "boolean" && scanner.isScanning) {
                    await scanner.stop();
                }
            } catch { /* ignore */ }
            try {
                if (typeof scanner.clear === "function") {
                    scanner.clear();
                }
            } catch { /* ignore */ }
        }

        try {
            document.querySelectorAll("video").forEach((video) => {
                const stream = video.srcObject as MediaStream | null;
                if (stream) {
                    stream.getTracks().forEach((track) => track.stop());
                }
                video.srcObject = null;
            });
        } catch { /* ignore */ }
    };

    const goToDashboard = async () => {
        if (isNavigatingAwayRef.current) return;
        isNavigatingAwayRef.current = true;
        await stopCameraCompletely();
        // location.replace destrói o histórico e o bfcache desta página
        window.location.replace("/dashboard");
    };

    useEffect(() => {
        isMountedRef.current = true;
        hasScannedRef.current = false;
        isNavigatingAwayRef.current = false;

        // 1. Se a página vier do bfcache (botão voltar nativo), destrói tudo e vai pro dashboard
        const handlePageShow = (event: PageTransitionEvent) => {
            if (event.persisted) {
                // Força recarga real saindo da página congelada
                window.location.replace("/dashboard");
            }
        };
        window.addEventListener("pageshow", handlePageShow);

        // 2. Ao sair da página por qualquer motivo (fechar aba, trocar app, etc)
        const handlePageHide = () => {
            stopCameraCompletely();
        };
        window.addEventListener("pagehide", handlePageHide);

        // 3. Quando o celular bloqueia tela ou vai para segundo plano, apaga a câmera
        const handleVisibility = () => {
            if (document.visibilityState === "hidden") {
                stopCameraCompletely();
            } else if (document.visibilityState === "visible") {
                // Se voltou para a aba mas a câmera já não está ativa, redireciona
                if (!scannerRef.current) {
                    window.location.replace("/dashboard");
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibility);

        const startScanner = async () => {
            try {
                const { Html5Qrcode } = await import("html5-qrcode");
                if (!isMountedRef.current || isNavigatingAwayRef.current) return;

                const element = document.getElementById("reader");
                if (!element) return;

                const html5QrCode = new Html5Qrcode("reader");
                scannerRef.current = html5QrCode;

                await html5QrCode.start(
                    { facingMode: "environment" },
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    async (decodedText) => {
                        if (hasScannedRef.current || isNavigatingAwayRef.current) return;
                        hasScannedRef.current = true;

                        // Para a câmera imediatamente
                        await stopCameraCompletely();
                        if (!isMountedRef.current) return;

                        setIsScanning(false);
                        setLoading(true);
                        setError("");

                        try {
                            const urlObj = new URL(decodedText);
                            const pathParts = urlObj.pathname.split("/");
                            const code = pathParts[pathParts.length - 1];
                            if (!code) throw new Error("QR Code inválido.");

                            const res = await fetch("/api/qrcodes");
                            if (!res.ok) throw new Error("Erro ao conectar com o servidor.");
                            const items = await res.json();
                            const foundItem = items.find((i: any) => i.code === code);

                            if (foundItem) {
                                isNavigatingAwayRef.current = true;
                                // location.replace destrói a página de scan do histórico
                                window.location.replace(`/qrcodes/${foundItem._id}`);
                            } else {
                                hasScannedRef.current = false;
                                isNavigatingAwayRef.current = false;
                                setError(`QR Code "${code}" não encontrado no sistema.`);
                                setLoading(false);
                                setIsScanning(true);
                            }
                        } catch {
                            hasScannedRef.current = false;
                            isNavigatingAwayRef.current = false;
                            setError("O código lido não é válido ou não pertence a este sistema.");
                            setLoading(false);
                            setIsScanning(true);
                        }
                    },
                    () => { }
                );
            } catch {
                if (!isMountedRef.current) return;
                setError("Não foi possível acessar a câmera. Verifique as permissões do navegador.");
                setIsScanning(false);
            }
        };

        const timer = setTimeout(() => {
            startScanner();
        }, 250);

        return () => {
            isMountedRef.current = false;
            clearTimeout(timer);
            window.removeEventListener("pageshow", handlePageShow);
            window.removeEventListener("pagehide", handlePageHide);
            document.removeEventListener("visibilitychange", handleVisibility);
            stopCameraCompletely();
        };
    }, []);

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
            <header className="border-b border-zinc-800/60 bg-[#121214]/80 backdrop-blur-md sticky top-0 z-10">
                <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-4">
                    <button
                        onClick={goToDashboard}
                        className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-lg font-semibold tracking-tight flex items-center gap-2">
                        <Camera size={20} className="text-indigo-500" />
                        Ler QR Code
                    </h1>
                </div>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-md mx-auto w-full">
                <div className="w-full bg-[#121214] border border-zinc-800 rounded-2xl p-6 flex flex-col items-center shadow-xl">
                    <p className="text-sm text-zinc-400 text-center mb-6">
                        Aponte a câmera do celular para o QR Code impresso na plaquinha para vincular.
                    </p>

                    <div className="w-full aspect-square bg-black rounded-xl overflow-hidden relative border border-zinc-800 mb-6">
                        <div id="reader" className="w-full h-full"></div>

                        {(!isScanning || loading) && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10">
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin text-indigo-500 mb-2" size={32} />
                                        <p className="text-sm font-medium text-white">Buscando no banco...</p>
                                    </>
                                ) : (
                                    <>
                                        <QrCode className="text-zinc-600 mb-2" size={48} />
                                        <p className="text-sm font-medium text-zinc-400">Câmera pausada</p>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="w-full bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl text-center mb-4">
                            ⚠️ {error}
                        </div>
                    )}

                    {error && (
                        <button
                            onClick={() => window.location.reload()}
                            className="text-sm text-indigo-400 hover:text-indigo-300 underline"
                        >
                            Tentar novamente
                        </button>
                    )}
                </div>
            </main>
        </div>
    );
}