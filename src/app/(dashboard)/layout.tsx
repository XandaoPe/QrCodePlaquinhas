import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-screen overflow-hidden bg-[#09090b]">
            <aside className="hidden md:flex shrink-0">
                <Suspense fallback={<div className="p-6 text-zinc-500 text-sm">Carregando...</div>}>
                    <Sidebar />
                </Suspense>
            </aside>

            <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
                {children}
            </main>

            <div className="md:hidden">
                <Suspense fallback={null}>
                    <Sidebar />
                </Suspense>
            </div>
        </div>
    );
}