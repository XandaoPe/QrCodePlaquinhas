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

    // Função que encerra a câmera de forma agressiva (libera o hardware de verdade)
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

        // Mata qualquer track de vídeo residual (garante que a luz da câmera apague)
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
        setLoading(false);
        setIsScanning(false);
        setError("");
        hasScannedRef.current = false;
        await stopCameraCompletely();
        router.replace("/dashboard");
    };

    useEffect(() => {
        isMountedRef.current = true;
        hasScannedRef.current = false;

        // 1. Intercepta botão Voltar nativo do Android
        window.history.pushState({ scanPage: true }, "");
        const handlePopState = () => {
            goToDashboard();
        };
        window.addEventListener("popstate", handlePopState);

        // 2. Detecta saída da página (botão voltar, fechar aba, navegação)
        const handlePageHide = () => {
            stopCameraCompletely();
        };
        window.addEventListener("pagehide", handlePageHide);

        // 3. Se a página for restaurada do bfcache, NÃO reabre a câmera: vai para o dashboard
        const handlePageShow = (event: PageTransitionEvent) => {
            if (event.persisted) {
                window.location.replace("/dashboard");
            }
        };
        window.addEventListener("pageshow", handlePageShow);

        // 4. Se o app for para segundo plano / tela bloquear / trocar de app, desliga a câmera
        const handleVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                stopCameraCompletely();
            } else if (document.visibilityState === "visible") {
                // Ao voltar para o app, se já não está escaneando, manda pro dashboard
                if (!isScanning || loading) {
                    window.location.replace("/dashboard");
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);

        const startScanner = async () => {
            try {
                const { Html5Qrcode } = await import("html5-qrcode");
                if (!isMountedRef.current) return;

                const element = document.getElementById("reader");
                if (!element) return;

                const html5QrCode = new Html5Qrcode("reader");
                scannerRef.current = html5QrCode;

                await html5QrCode.start(
                    { facingMode: "environment" },
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    async (decodedText) => {
                        if (hasScannedRef.current) return;
                        hasScannedRef.current = true;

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
                                router.replace(`/qrcodes/${foundItem._id}`);
                            } else {
                                hasScannedRef.current = false;
                                setError(`QR Code "${code}" não encontrado no sistema.`);
                                setLoading(false);
                            }
                        } catch {
                            hasScannedRef.current = false;
                            setError("O código lido não é válido ou não pertence a este sistema.");
                            setLoading(false);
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
            window.removeEventListener("popstate", handlePopState);
            window.removeEventListener("pagehide", handlePageHide);
            window.removeEventListener("pageshow", handlePageShow);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            stopCameraCompletely();
        };
    }, [router, isScanning, loading]);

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