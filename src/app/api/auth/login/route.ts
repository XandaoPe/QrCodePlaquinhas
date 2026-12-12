import { NextRequest, NextResponse } from "next/server";
import { setSession, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
    const { password } = await req.json();

    if (!password) {
        return NextResponse.json({ error: "Senha obrigatória" }, { status: 400 });
    }

    const okPass = verifyPassword(password);

    if (!okPass) {
        return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    // Loga usando um e-mail fixo
    await setSession("moveis.carvalho@hotmail.com");
    return NextResponse.json({ ok: true });
}