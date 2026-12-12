import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SECRET = process.env.AUTH_SECRET!;
const COOKIE = "admin_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 365 * 10; //10 anos

/* ---------- Senha ---------- */
export function hashPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = createHash("sha256").update(salt + password).digest("hex");
    return `sha256$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
    const [algo, salt, hash] = stored.split("$");
    if (algo !== "sha256" || !salt || !hash) return false;
    const calc = createHash("sha256").update(salt + password).digest("hex");
    return timingSafeEqual(Buffer.from(calc), Buffer.from(hash));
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