import Link from "next/link";
import { QrCode, PlusCircle, Link2, Printer, ArrowRight, Camera } from "lucide-react";

export default function DashboardPage() {
    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
            <header>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-2">Bem-vindo ao Painel</h1>
                <p className="text-sm md:text-base text-zinc-400">Gerencie seus QR Codes dinâmicos, vincule URLs e imprima lotes.</p>
            </header>

            {/* Botão de Destaque para o Leitor */}
            <Link href="/qrcodes/scan" className="block bg-indigo-600 hover:bg-indigo-500 transition-colors rounded-2xl p-6 shadow-lg shadow-indigo-500/20 group">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                            <Camera size={28} className="text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-white mb-0.5">Escanear e Vincular</h2>
                            <p className="text-indigo-100 text-xs md:text-sm">Use a câmera para ler a plaquinha e vincular na hora.</p>
                        </div>
                    </div>
                    <ArrowRight className="text-white opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all hidden sm:block" size={24} />
                </div>
            </Link>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                <div className="bg-[#121214] border border-zinc-800/60 p-5 md:p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-emerald-500/10 p-3 rounded-xl mb-4 text-emerald-400"><QrCode size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Criar QRs</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Gere códigos sequenciais em branco para imprimir e vender.</p>
                    <Link href="/qrcodes/new" className="text-emerald-400 text-sm font-medium hover:text-emerald-300 flex items-center gap-1">
                        Gerar lote <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="bg-[#121214] border border-zinc-800/60 p-5 md:p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-amber-500/10 p-3 rounded-xl mb-4 text-amber-400"><Link2 size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Meus Vínculos</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Gerencie os destinos (WhatsApp, Pix, Sites) já cadastrados.</p>
                    <Link href="/qrcodes" className="text-amber-400 text-sm font-medium hover:text-amber-300 flex items-center gap-1">
                        Lista completa <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="bg-[#121214] border border-zinc-800/60 p-5 md:p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-sky-500/10 p-3 rounded-xl mb-4 text-sky-400"><Printer size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Impressão</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Imprima em lote em folha A4 de forma rápida e organizada.</p>
                    <Link href="/qrcodes" className="text-sky-400 text-sm font-medium hover:text-sky-300 flex items-center gap-1">
                        Ir para impressão <ArrowRight size={14} />
                    </Link>
                </div>
            </div>
        </div>
    );
}