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
        return html("QR não vinculado", "Aguardando ativação.", 200);
    }

    // Conta o scan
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
    // Decodifica o código para mostrar o nome do beneficiário na tela
    let nomeBeneficiario = "Recebedor";
    try {
        const match = pixCode.match(/([0-9]{2})[A-Za-z0-9\s]+/g);
        if (match && match.length > 0) {
            // Procura pela tag 59 (Nome do Recebedor no padrão EMV)
            const nomeTag = match.find(m => m.startsWith("59"));
            if (nomeTag) {
                nomeBeneficiario = nomeTag.substring(2);
            }
        }
    } catch (e) { }

    return new NextResponse(
        `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Pagar com Pix</title>
    <style>
      body{font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;
      min-height:100vh;margin:0;background:#f8fafc;color:#0f172a;text-align:center;padding:24px}
      .card{background:#fff;padding:32px;border-radius:20px;box-shadow:0 10px 30px rgba(0,0,0,.05);max-width:420px;width:100%}
      .icon{font-size:40px;margin-bottom:10px}
      h1{margin:0 0 8px;font-size:22px;color:#0f172a}
      .name{font-size:16px;color:#3b82f6;font-weight:bold;margin-bottom:20px;display:block}
      p{color:#64748b;margin:0 0 24px;font-size:14px;line-height:1.5}
      textarea{width:100%;height:100px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;
      font-family:monospace;font-size:11px;resize:none;margin-bottom:16px;background:#f8fafc;color:#334155;text-align:left}
      .btn-group{display:flex;gap:10px;flex-direction:column}
      button{background:#3b82f6;color:white;border:none;padding:16px;border-radius:12px;font-size:16px;
      font-weight:bold;width:100%;cursor:pointer;transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:8px}
      button:hover{background:#2563eb;transform:translateY(-1px)}
      .success{display:none;margin-top:16px;color:#10b981;font-weight:bold;text-align:center}
      .hidden { display: none !important; }
    </style></head>
    <body>
      <div class="card">
        <div class="icon">💸</div>
        <h1>Pagamento via Pix</h1>
        <span class="name">${nomeBeneficiario}</span>
        <p>Copie o código ao lado, abra o app do seu banco e escolha a opção <strong>"Pix Copia e Cola"</strong>.</p>
        <textarea readonly id="pixCode">${pixCode}</textarea>
        <div class="btn-group">
            <button onclick="copyPix()">📋 Copiar Código Pix</button>
        </div>
        <div class="success" id="msg">Código copiado! Agora cole no seu banco.</div>
      </div>
      <script>
        function copyPix() {
          const textarea = document.getElementById("pixCode");
          textarea.select();
          textarea.setSelectionRange(0, 99999);
          navigator.clipboard.writeText(textarea.value).then(() => {
            document.getElementById("msg").style.display = "block";
            setTimeout(() => { document.getElementById("msg").style.display = "none"; }, 4000);
          });
        }
      </script>
    </body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
}