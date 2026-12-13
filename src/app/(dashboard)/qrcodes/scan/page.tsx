"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Camera, QrCode, Loader2 } from "lucide-react";

export default function ScanQrPage() {
    const router = useRouter();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [isScanning, setIsScanning] = useState(true);
    const scannerRef = useRef<any>(null);

    useEffect(() => {
        // Importação dinâmica para não quebrar no SSR (Server-Side Rendering)
        import("html5-qrcode").then(({ Html5Qrcode }) => {
            const html5QrCode = new Html5Qrcode("reader");
            scannerRef.current = html5QrCode;

            html5QrCode.start(
                { facingMode: "environment" }, // Câmera traseira
                { fps: 10, qrbox: { width: 250, height: 250 } },
                async (decodedText) => {
                    // Quando lê o QR Code, para a câmera
                    html5QrCode.stop().then(() => setIsScanning(false)).catch(console.error);

                    setLoading(true);
                    setError("");

                    try {
                        // A URL lida será algo como: https://seudominio.com/r/QR-0001
                        // Vamos extrair apenas o "QR-0001"
                        const urlObj = new URL(decodedText);
                        const pathParts = urlObj.pathname.split("/");
                        const code = pathParts[pathParts.length - 1];

                        if (!code) throw new Error("QR Code inválido.");

                        // Busca o QR no banco de dados
                        const res = await fetch("/api/qrcodes");
                        if (!res.ok) throw new Error("Erro ao conectar com o servidor.");

                        const items = await res.json();
                        const foundItem = items.find((i: any) => i.code === code);

                        if (foundItem) {
                            // Se encontrou, redireciona para a página de vínculo
                            router.push(`/qrcodes/${foundItem._id}`);
                        } else {
                            setError(`QR Code "${code}" não encontrado no sistema.`);
                            setLoading(false);
                        }
                    } catch (err: any) {
                        setError("O código lido não é válido ou não pertence a este sistema.");
                        setLoading(false);
                    }
                },
                (errorMessage) => {
                    // Erros de leitura (ex: nenhum QR na tela) são ignorados para não poluir o console
                }
            ).catch((err) => {
                setError("Não foi possível acessar a câmera. Verifique as permissões do navegador.");
                setIsScanning(false);
            });
        });

        // Limpeza ao sair da tela
        return () => {
            if (scannerRef.current) {
                scannerRef.current.stop().catch(console.error);
            }
        };
    }, [router]);

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
            <header className="border-b border-zinc-800/60 bg-[#121214]/80 backdrop-blur-md sticky top-0 z-10">
                <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-4">
                    <Link href="/dashboard" className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </Link>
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

                    {/* Área do leitor da câmera */}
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