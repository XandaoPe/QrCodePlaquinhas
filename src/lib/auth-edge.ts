const SECRET = "minha_chave_secreta_super_segura_123456789";

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> { // <-- Tipo explícito aqui
    const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
}

export async function verifyTokenEdge(token: string): Promise<boolean> {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return false;

    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(SECRET),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
    );

    const valid = await crypto.subtle.verify(
        "HMAC",
        key,
        b64urlToBytes(sig),
        new TextEncoder().encode(`${header}.${body}`)
    );
    if (!valid) return false;

    try {
        const payload = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/")));
        return typeof payload.exp === "number" && payload.exp > Date.now();
    } catch {
        return false;
    }
}