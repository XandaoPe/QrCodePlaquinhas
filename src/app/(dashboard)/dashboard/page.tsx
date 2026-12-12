import Link from "next/link";
import { QrCode, PlusCircle, Link2, Printer, ArrowRight } from "lucide-react";

export default function DashboardPage() {
    return (
        <div className="p-8 max-w-5xl mx-auto space-y-8">
            <header>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Bem-vindo ao Painel</h1>
                <p className="text-zinc-400">Gerencie seus QR Codes dinâmicos, vincule URLs e imprima lotes.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#121214] border border-zinc-800/60 p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-indigo-500/10 p-3 rounded-xl mb-4 text-indigo-400"><QrCode size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Criar QRs</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Gere códigos sequenciais em branco para imprimir e vender.</p>
                    <Link href="/qrcodes/new" className="text-indigo-400 text-sm font-medium hover:text-indigo-300 flex items-center gap-1">
                        Gerar lote <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="bg-[#121214] border border-zinc-800/60 p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-emerald-500/10 p-3 rounded-xl mb-4 text-emerald-400"><Link2 size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Vincular Destinos</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Pegue os QRs impressos e direcione para as URLs dos clientes.</p>
                    <Link href="/qrcodes" className="text-emerald-400 text-sm font-medium hover:text-emerald-300 flex items-center gap-1">
                        Meus QRs <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="bg-[#121214] border border-zinc-800/60 p-6 rounded-2xl flex flex-col items-start">
                    <div className="bg-amber-500/10 p-3 rounded-xl mb-4 text-amber-400"><Printer size={24} /></div>
                    <h2 className="text-lg font-semibold mb-1">Impressão</h2>
                    <p className="text-sm text-zinc-400 mb-6 flex-1">Selecione múltiplos QRs para imprimir em folha A4.</p>
                    <Link href="/qrcodes" className="text-amber-400 text-sm font-medium hover:text-amber-300 flex items-center gap-1">
                        Ir para impressão <ArrowRight size={14} />
                    </Link>
                </div>
            </div>

            <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-2xl">
                <h3 className="text-lg font-semibold text-indigo-400 mb-2">Como funciona o fluxo?</h3>
                <ol className="list-decimal list-inside text-sm text-zinc-300 space-y-2">
                    <li>Acesse <strong>Gerar Lote</strong> e crie a quantidade de QRs desejada.</li>
                    <li>Imprima e entregue os cartões para seus clientes.</li>
                    <li>Quando o cliente ativar, acesse <strong>Meus QRs</strong>, clique em <strong>Vincular</strong> e coloque a URL.</li>
                    <li>O QR já impresso automaticamente passará a redirecionar para o novo destino.</li>
                </ol>
            </div>
        </div>
    );
}