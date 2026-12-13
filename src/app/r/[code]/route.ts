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

    // fire-and-forget (conta o scan)
    col.updateOne({ _id: item._id }, { $inc: { scans: 1 } }).catch(() => { });

    // Se for um código Pix (Copia e Cola)
    if (item.targetUrl.startsWith("000201")) {
        return pixPage(item.targetUrl);
    }

    // Se for link normal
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

function pixPage(pixCode: string) {
    return new NextResponse(
        `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Pagamento via Pix</title>
    <style>
      body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;
      min-height:100vh;margin:0;background:#f0fdf4;color:#166534;text-align:center;padding:24px}
      .card{background:#fff;padding:32px;border-radius:16px;box-shadow:0 10px 25px rgba(0,0,0,.05);max-width:420px;width:100%}
      h1{margin:0 0 12px;font-size:22px;color:#065f46}
      p{color:#047857;margin:0 0 24px;font-size:15px}
      textarea{width:100%;height:100px;padding:12px;border:1px solid #d1d5db;border-radius:8px;
      font-family:monospace;font-size:12px;resize:none;margin-bottom:16px;background:#f9fafb}
      button{background:#059669;color:white;border:none;padding:14px;border-radius:8px;font-size:16px;
      font-weight:bold;width:100%;cursor:pointer;transition:background 0.2s}
      button:hover{background:#047857}
      .success{display:none;margin-top:16px;color:#065f46;font-weight:bold}
    </style></head>
    <body>
      <div class="card">
        <h1>Pagamento via Pix</h1>
        <p>Copie o código abaixo e cole no aplicativo do seu banco.</p>
        <textarea readonly id="pixCode">${pixCode}</textarea>
        <button onclick="copyPix()">Copiar Código Pix</button>
        <div class="success" id="msg">Código copiado com sucesso!</div>
      </div>
      <script>
        function copyPix() {
          const textarea = document.getElementById("pixCode");
          textarea.select();
          textarea.setSelectionRange(0, 99999);
          navigator.clipboard.writeText(textarea.value).then(() => {
            document.getElementById("msg").style.display = "block";
            setTimeout(() => { document.getElementById("msg").style.display = "none"; }, 3000);
          });
        }
      </script>
    </body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
}