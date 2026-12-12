import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-screen overflow-hidden bg-[#09090b]">
            {/* Sidebar envolvida em Suspense para o Next.js 16 não reclamar do usePathname */}
            <aside className="w-64 border-r border-zinc-800/60 bg-[#121214] flex flex-col hidden md:flex">
                <Suspense fallback={<div className="p-6 text-zinc-500 text-sm">Carregando menu...</div>}>
                    <Sidebar />
                </Suspense>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {children}
            </main>
        </div>
    );
}