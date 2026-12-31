"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { Download, Send, Loader2, Camera, X, ScanLine, Wifi, Eye, EyeOff, AlertCircle } from "lucide-react";

type Security = "WPA" | "WEP" | "nopass";

const HISTORY_KEY = "wifi_ssid_history";

function escapeWifi(s: string) {
    return s.replace(/([\\;,:"])/g, "\\$1");
}

function buildWifiString(ssid: string, password: string, security: Security, hidden: boolean) {
    const s = escapeWifi(ssid);
    const p = security === "nopass" ? "" : escapeWifi(password);

    if (security === "nopass") {
        return hidden
            ? `WIFI:T:nopass;S:${s};H:true;;`
            : `WIFI:T:nopass;S:${s};;`;
    }

    return hidden
        ? `WIFI:T:${security};S:${s};P:${p};H:true;;`
        : `WIFI:T:${security};S:${s};P:${p};;`;
}

function parseWifiString(raw: string): {
    ssid: string;
    password: string;
    security: Security;
    hidden: boolean;
} | null {
    const text = raw.trim();
    if (!text.startsWith("WIFI:")) return null;

    let body = text.slice(5);
    if (body.endsWith(";;")) body = body.slice(0, -2);

    const fields: Record<string, string> = {};
    let i = 0;
    while (i < body.length) {
        const key = body[i];
        if (body[i + 1] !== ":") break;
        i += 2;
        let value = "";
        while (i < body.length) {
            const ch = body[i];
            if (ch === "\\" && i + 1 < body.length) {
                value += body[i + 1];
                i += 2;
                continue;
            }
            if (ch === ";") {
                i += 1;
                break;
            }
            value += ch;
            i += 1;
        }
        fields[key] = value;
    }

    const t = (fields.T || "WPA").toUpperCase();
    const security: Security = t === "WEP" ? "WEP" : t === "NOPASS" ? "nopass" : "WPA";

    return {
        ssid: fields.S || "",
        password: fields.P || "",
        security,
        hidden: (fields.H || "false").toLowerCase() === "true",
    };
}

function getHistory(): string[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = localStorage.getItem(HISTORY_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveToHistory(ssid: string) {
    if (typeof window === "undefined" || !ssid.trim()) return;
    try {
        const hist = getHistory();
        const without = hist.filter((s) => s.toLowerCase() !== ssid.toLowerCase());
        const next = [ssid, ...without].slice(0, 20);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
}

export default function WifiGenerator() {
    const [ssid, setSsid] = useState("");
    const [password, setPassword] = useState("");
    const [security, setSecurity] = useState<Security>("WPA");
    const [hidden, setHidden] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordOnCard, setShowPasswordOnCard] = useState(true);
    const [loading, setLoading] = useState(false);

    const [isScanning, setIsScanning] = useState(false);
    const scannerRef = useRef<any>(null);
    const printRef = useRef<HTMLDivElement>(null);

    const wifiString = ssid
        ? buildWifiString(ssid, password, security, hidden)
        : "";

    const canGenerate = ssid.trim().length > 0 && (security === "nopass" || password.length > 0);

    // Verificação de variações de caixa contra o histórico
    const suggestion = useMemo(() => {
        const q = ssid.trim().toLowerCase();
        if (!q) return null;
        const hist = getHistory();
        const match = hist.find((h) => h.toLowerCase() === q && h !== ssid);
        return match || null;
    }, [ssid]);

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
            const element = document.getElementById("wifi-reader");
            if (!element) return;

            const html5QrCode = new Html5Qrcode("wifi-reader");
            scannerRef.current = html5QrCode;

            await html5QrCode.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 250, height: 250 } },
                (decodedText) => {
                    const parsed = parseWifiString(decodedText);
                    if (parsed) {
                        setSsid(parsed.ssid);
                        setPassword(parsed.password);
                        setSecurity(parsed.security);
                        setHidden(parsed.hidden);
                        saveToHistory(parsed.ssid);
                        stopScanner();
                    } else {
                        alert("O QR lido não é um QR de Wi-Fi válido (deve começar com WIFI:).");
                        stopScanner();
                    }
                },
                () => { }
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
        if (!printRef.current || !wifiString) return;
        setLoading(true);
        saveToHistory(ssid);
        try {
            const dataUrl = await toPng(printRef.current, { pixelRatio: 4 });
            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [96, 148] });
            pdf.addImage(dataUrl, "PNG", 0, 0, 96, 148);
            pdf.save(`wifi-${ssid.replace(/\s+/g, "_") || "rede"}.pdf`);
        } catch (error) {
            console.error("Erro ao gerar PDF", error);
        } finally {
            setLoading(false);
        }
    }

    async function sharePngToWhatsApp() {
        if (!printRef.current || !wifiString) return;
        setLoading(true);
        saveToHistory(ssid);

        try {
            const dataUrl = await toPng(printRef.current, { pixelRatio: 4 });
            const blob = await (await fetch(dataUrl)).blob();
            const file = new File([blob], `wifi-${ssid.replace(/\s+/g, "_") || "rede"}.png`, { type: "image/png" });
            const textMessage = `Olá! Segue o QR Code para conectar na rede Wi-Fi "${ssid}".`;

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: 'Conexão Wi-Fi',
                    text: textMessage,
                });
            } else {
                const a = document.createElement("a");
                a.href = dataUrl;
                a.download = `wifi-${ssid.replace(/\s+/g, "_") || "rede"}.png`;
                a.click();
                const url = `https://wa.me/?text=${encodeURIComponent(textMessage + " (Anexe a imagem que foi baixada)")}`;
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
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                        <Wifi size={20} className="text-indigo-400" />
                        Gerador de Cartão Wi-Fi (9,6 x 14,8 cm)
                    </h2>

                    {/* SSID */}
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Nome da Rede (SSID)</label>
                        <div className="relative">
                            <input
                                value={ssid}
                                onChange={(e) => setSsid(e.target.value)}
                                placeholder="Ex: MinhaRede_5G"
                                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 pr-12 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                            <button
                                onClick={() => {
                                    setIsScanning(true);
                                    setTimeout(() => startScanner(), 400);
                                }}
                                title="Escanear QR de Wi-Fi do celular"
                                className="absolute top-1.5 right-2 p-2 bg-zinc-800 hover:bg-zinc-700 text-indigo-400 rounded-lg transition-colors"
                            >
                                <Camera size={18} />
                            </button>
                        </div>

                        {/* Sugestão de correção de caixa */}
                        {suggestion && (
                            <div className="mt-2 flex items-start gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs p-2.5 rounded-lg">
                                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    Já usamos <strong>{suggestion}</strong> antes. Corrigir?
                                    <button
                                        type="button"
                                        onClick={() => setSsid(suggestion)}
                                        className="ml-2 underline font-semibold hover:text-amber-200"
                                    >
                                        Usar "{suggestion}"
                                    </button>
                                </div>
                            </div>
                        )}

                        <p className="text-xs text-zinc-500 mt-1">
                            Ou clique na câmera para ler o QR de compartilhamento do celular.
                        </p>
                    </div>

                    {/* Senha */}
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Senha</label>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={security === "nopass" ? "Rede aberta (sem senha)" : "Senha da rede"}
                                disabled={security === "nopass"}
                                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 pr-10 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    {/* Segurança */}
                    <div>
                        <label className="block text-sm mb-1 text-zinc-300">Segurança</label>
                        <select
                            value={security}
                            onChange={(e) => setSecurity(e.target.value as Security)}
                            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        >
                            <option value="WPA">WPA / WPA2 / WPA3</option>
                            <option value="WEP">WEP</option>
                            <option value="nopass">Aberta (sem senha)</option>
                        </select>
                    </div>

                    {/* Oculta */}
                    <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={hidden}
                            onChange={(e) => setHidden(e.target.checked)}
                            className="w-4 h-4 accent-indigo-500"
                        />
                        Rede oculta (não exibe o SSID)
                    </label>

                    {/* Mostrar senha na plaquinha */}
                    <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPasswordOnCard}
                            onChange={(e) => setShowPasswordOnCard(e.target.checked)}
                            disabled={security === "nopass"}
                            className="w-4 h-4 accent-indigo-500 disabled:opacity-50"
                        />
                        Mostrar senha na plaquinha
                    </label>

                    <div className="pt-4 flex flex-col gap-3">
                        <button
                            onClick={sharePngToWhatsApp}
                            disabled={loading || !canGenerate}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-lg shadow-emerald-600/20"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                            Enviar Imagem no WhatsApp
                        </button>

                        <button
                            onClick={generatePdf}
                            disabled={loading || !canGenerate}
                            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Baixar PDF (9,6 x 14,8 cm)
                        </button>
                    </div>
                </div>

                {/* Área de Prévia - Proporção 96x148mm (9,6 x 14,8 cm) */}
                <div className="flex-1 flex justify-center">
                    <div
                        ref={printRef}
                        className="relative w-[360px] aspect-[96/148] bg-white rounded-xl overflow-hidden shadow-2xl"
                    >
                        {/* Imagem de Fundo */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/wifi.png"
                            alt="Fundo Wi-Fi 9,6x14,8cm"
                            className="absolute inset-0 w-full h-full"
                            style={{ objectFit: "fill" }}
                        />

                        {/* QR Code + informações abaixo, dentro da área branca */}
                        {wifiString && (
                            <div className="absolute bottom-[2%] left-0 right-0 flex flex-col items-center px-4">
                                <div
                                    className="bg-white rounded-xl shadow-md"
                                    style={{ padding: "14px" }}
                                >
                                    <QRCodeCanvas
                                        value={wifiString}
                                        size={170}
                                        level="H"
                                        bgColor="#ffffff"
                                        fgColor="#000000"
                                    />
                                </div>

                                {/* Informações abaixo do QR Code */}
                                <div className="w-full max-w-[250px] bg-white/95 rounded-lg px-2.5 py-1.5 mt-1 shadow-sm border border-gray-200 text-center">
                                    <p className="text-[11px] font-bold text-black leading-tight break-words">
                                        {ssid}
                                    </p>

                                    {security !== "nopass" && showPasswordOnCard && password ? (
                                        <p className="text-[10px] text-gray-700 leading-tight mt-0.5 break-all">
                                            Senha: <span className="font-semibold">{password}</span>
                                            <span className="mx-1 text-gray-400">•</span>
                                            Segurança: <span className="font-semibold">{security}</span>
                                        </p>
                                    ) : security !== "nopass" ? (
                                        <p className="text-[10px] text-gray-500 leading-tight mt-0.5">
                                            Segurança: <span className="font-semibold">{security}</span>
                                        </p>
                                    ) : (
                                        <p className="text-[10px] text-gray-700 leading-tight mt-0.5">
                                            Rede aberta (sem senha)
                                        </p>
                                    )}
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
                                <ScanLine size={18} className="text-indigo-500" /> Ler QR de Wi-Fi
                            </h3>
                            <button onClick={stopScanner} className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="relative aspect-square bg-black w-full">
                            <div id="wifi-reader" className="w-full h-full"></div>
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-48 h-48 border-2 border-indigo-500 rounded-lg opacity-50"></div>
                            </div>
                        </div>

                        <div className="p-4 text-center">
                            <p className="text-xs text-zinc-400">
                                Aponte a câmera para o QR Code de compartilhamento de Wi-Fi do celular.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}