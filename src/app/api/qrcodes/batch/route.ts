import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import type { QrDoc, QrSettings } from "@/lib/types";

export async function POST(req: NextRequest) {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

    const body = await req.json();
    const quantity = Number(body.quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
        return NextResponse.json(
            { error: "Quantidade deve ser inteiro entre 1 e 500" },
            { status: 400 }
        );
    }

    const db = await getDb();

    // Incremento atômico do contador — impossível duplicidade
    const settings = await db
        .collection<QrSettings>("settings")
        .findOneAndUpdate(
            { _id: "qr" as any },
            { $inc: { lastNumber: quantity } },
            { returnDocument: "after" }
        );

    if (!settings) {
        return NextResponse.json({ error: "Settings não encontrado" }, { status: 500 });
    }

    const startNumber = settings.lastNumber - quantity + 1;
    const now = new Date();

    const docs: Omit<QrDoc, "_id">[] = [];
    for (let i = 0; i < quantity; i++) {
        const num = startNumber + i;
        const code = settings.prefix + String(num).padStart(settings.padding, "0");
        docs.push({
            code,
            active: true,
            scans: 0,
            createdAt: now,
            updatedAt: now,
        });
    }

    try {
        await db.collection<QrDoc>("qrcodes").insertMany(docs as QrDoc[], { ordered: true });
    } catch (err: any) {
        // Se por algum motivo houver colisão (ex: settings manipulado), retorna erro
        return NextResponse.json(
            { error: "Falha ao gerar códigos. Verifique duplicidade.", detail: err?.message },
            { status: 409 }
        );
    }

    return NextResponse.json({ created: quantity, first: docs[0].code, last: docs[docs.length - 1].code });
}