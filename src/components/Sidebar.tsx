"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, QrCode, Settings, LogOut, PlusCircle } from "lucide-react";

export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();

    async function logout() {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
    }

    const navItems = [
        { label: "Visão Geral", href: "/dashboard", icon: LayoutDashboard },
        { label: "Meus QRs", href: "/qrcodes", icon: QrCode },
        { label: "Gerar Lote", href: "/qrcodes/new", icon: PlusCircle },
        { label: "Configurações", href: "/qrcodes/settings", icon: Settings },
    ];

    return (
        <>
            <div className="h-16 flex items-center px-6 border-b border-zinc-800/60 gap-3">
                <div className="bg-indigo-600 p-1.5 rounded-lg shadow-lg shadow-indigo-500/20">
                    <QrCode size={20} className="text-white" />
                </div>
                <span className="font-semibold text-lg tracking-tight">QR System</span>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-1">
                {navItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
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
                    Sair do Sistema
                </button>
            </div>
        </>
    );
}