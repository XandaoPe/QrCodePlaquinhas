import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// AUTH_SECRET também fixo no código para não depender da Vercel
const SECRET = "minha_chave_secreta_super_segura_123456789";
const COOKIE = "admin_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 365 * 10; // 10 anos

// Hash fixa da sua senha (substitua pelo resultado do comando do Passo 1)
const HARDCODED_PASSWORD_HASH = "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3";

/* ---------- Senha ---------- */
export function verifyPassword(password: string): boolean {
    const calc = createHash("sha256").update(password).digest("hex");
    // Comparação segura contra ataques de timing
    return timingSafeEqual(Buffer.from(calc), Buffer.from(HARDCODED_PASSWORD_HASH));
}

/* ---------- Token ---------- */
function b64url(input: Buffer | string) {
    return Buffer.from(input).toString("base64url");
}

function sign(payload: string) {
    return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function createToken(data: object): string {
    const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = b64url(JSON.stringify({ ...data, exp: Date.now() + TTL_MS }));
    const sig = sign(`${header}.${body}`);
    return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): Record<string, unknown> | null {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return null;
    const expected = sign(`${header}.${body}`);
    if (expected.length !== sig.length) return null;
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
    try {
        const payload = JSON.parse(Buffer.from(body, "base64url").toString());
        if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
        return payload;
    } catch {
        return null;
    }
}

/* ---------- Sessão (via cookies) ---------- */
export async function setSession(email: string) {
    const token = createToken({ email });
    const store = await cookies();
    store.set(COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: TTL_MS / 1000,
    });
}

export async function clearSession() {
    (await cookies()).delete(COOKIE);
}

export async function getSessionEmail(): Promise<string | null> {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    const payload = verifyToken(token);
    return typeof payload?.email === "string" ? payload.email : null;
}