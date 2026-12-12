import { NextRequest, NextResponse } from "next/server";
import { setSession, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
    // Agora recebemos apenas a senha
    const { password } = await req.json();

    const envEmail = process.env.ADMIN_EMAIL;
    const envHash = process.env.ADMIN_PASSWORD_HASH;

    if (!envEmail || !envHash) {
        return NextResponse.json({ error: "Erro interno de configuração" }, { status: 500 });
    }

    const okPass = verifyPassword(password, envHash);

    if (!okPass) {
        return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    // Loga usando o e-mail que está no .env
    await setSession(envEmail);
    return NextResponse.json({ ok: true });
}