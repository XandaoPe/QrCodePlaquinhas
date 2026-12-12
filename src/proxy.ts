import { NextRequest, NextResponse } from "next/server";
import { verifyTokenEdge } from "@/lib/auth-edge";

export async function proxy(req: NextRequest) { // <-- Nome alterado aqui
    const { pathname } = req.nextUrl;

    // Rotas públicas
    if (pathname.startsWith("/r/") || pathname === "/login") {
        return NextResponse.next();
    }

    const token = req.cookies.get("admin_session")?.value;
    const ok = token ? await verifyTokenEdge(token) : false;

    if (!ok) {
        return NextResponse.redirect(new URL("/login", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/((?!api/auth|r/|_next|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)",
    ],
};