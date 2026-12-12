import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import type { QrDoc } from "@/lib/types";

export async function GET(
    _: NextRequest,
    ctx: { params: Promise<{ code: string }> }
) {
    const { code } = await ctx.params;

    const db = await getDb();
    const col = db.collection<QrDoc>("qrcodes");
    const item = await col.findOne({ code });

    if (!item) {
        return html("QR não encontrado", "Este QR Code não existe no sistema.", 404);
    }
    if (!item.active) {
        return html("QR desativado", "Este QR Code foi desativado.", 410);
    }
    if (!item.targetUrl) {
        return html(
            "QR ainda não vinculado",
            "Este QR Code existe, mas ainda não foi vinculado a um destino. Aguarde a ativação.",
            200
        );
    }

    // fire-and-forget
    col.updateOne({ _id: item._id }, { $inc: { scans: 1 } }).catch(() => { });

    return NextResponse.redirect(item.targetUrl, 302);
}

function html(title: string, msg: string, status: number) {
    return new NextResponse(
        `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title>
    <style>
      body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;
      min-height:100vh;margin:0;background:#f5f5f5;color:#222;text-align:center;padding:24px}
      .card{background:#fff;padding:40px;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,.08);max-width:420px}
      h1{margin:0 0 8px;font-size:22px}p{color:#666;margin:0}
    </style></head><body><div class="card"><h1>${title}</h1><p>${msg}</p></div></body></html>`,
        { status, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
}