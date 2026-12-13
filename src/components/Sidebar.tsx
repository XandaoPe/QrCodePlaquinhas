"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, QrCode, Settings, LogOut, PlusCircle, Camera, Wallet } from "lucide-react";

export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();

    async function logout() {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
    }

    const navItems = [
        { label: "Painel", href: "/dashboard", icon: LayoutDashboard },
        { label: "Escanear", href: "/qrcodes/scan", icon: Camera },
        { label: "Meus QRs", href: "/qrcodes", icon: QrCode },
        { label: "Pix Zap", href: "/qrcodes/pix", icon: Wallet },
        { label: "Novo", href: "/qrcodes/new", icon: PlusCircle },
        { label: "Config", href: "/qrcodes/settings", icon: Settings },
    ];

    // Função para checar se o item está ativo
    const isActive = (href: string) => {
        // Se for a raiz de QRs, só ativa se for EXATAMENTE /qrcodes
        if (href === "/qrcodes") {
            return pathname === "/qrcodes";
        }
        // Para os outros (ex: /qrcodes/scan), ativa se for exato ou se for sub-rota
        return pathname === href || pathname.startsWith(`${href}/`);
    };

    return (
        <>
            {/* Versão Desktop */}
            <div className="hidden md:flex flex-col h-full w-64 border-r border-zinc-800/60 bg-[#121214]">
                <div className="h-16 flex items-center px-6 border-b border-zinc-800/60 gap-3">
                    <div className="bg-indigo-600 p-1.5 rounded-lg shadow-lg shadow-indigo-500/20">
                        <QrCode size={20} className="text-white" />
                    </div>
                    <span className="font-semibold text-lg tracking-tight">QR System</span>
                </div>

                <nav className="flex-1 px-4 py-6 space-y-1">
                    {navItems.map((item) => {
                        const active = isActive(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active
                                        ? "bg-indigo-500/10 text-indigo-400"
                                        : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                                    }`}
                            >
                                <Icon size={18} />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-zinc-800/60">
                    <button
                        onClick={logout}
                        className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                    >
                        <LogOut size={18} />
                        Sair
                    </button>
                </div>
            </div>

            {/* Versão Mobile (Bottom Navigation) */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#121214] border-t border-zinc-800/60 z-50 flex items-center justify-around pb-safe pt-1">
                {navItems.map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center justify-center w-full py-2 gap-1 text-[10px] font-medium transition-colors ${active ? "text-indigo-400" : "text-zinc-500 hover:text-zinc-300"
                                }`}
                        >
                            <Icon size={20} className={active ? "fill-indigo-400/20" : ""} />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </>
    );
}