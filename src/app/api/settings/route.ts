import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import type { QrSettings } from "@/lib/types";

async function guard() {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    return null;
}

export async function GET() {
    const g = await guard();
    if (g) return g;

    const db = await getDb();
    const settings = await db.collection<QrSettings>("settings").findOne({ _id: "qr" as any });
    return NextResponse.json(settings);
}

export async function PATCH(req: NextRequest) {
    const g = await guard();
    if (g) return g;

    const body = await req.json();
    const { prefix, padding, lastNumber } = body;

    const update: Partial<QrSettings> = {};

    if (prefix !== undefined) {
        if (typeof prefix !== "string" || prefix.length > 20) {
            return NextResponse.json({ error: "Prefixo inválido (máx 20 chars)" }, { status: 400 });
        }
        update.prefix = prefix;
    }

    if (padding !== undefined) {
        const p = Number(padding);
        if (!Number.isInteger(p) || p < 1 || p > 10) {
            return NextResponse.json({ error: "Padding deve ser inteiro entre 1 e 10" }, { status: 400 });
        }
        update.padding = p;
    }

    if (lastNumber !== undefined) {
        const n = Number(lastNumber);
        if (!Number.isInteger(n) || n < 0) {
            return NextResponse.json({ error: "lastNumber deve ser inteiro >= 0" }, { status: 400 });
        }

        // Validação: não permitir lastNumber menor que o maior número já existente
        const db = await getDb();
        const current = await db.collection<QrSettings>("settings").findOne({ _id: "qr" as any });
        const currentPrefix = update.prefix ?? current?.prefix ?? "QR-";
        const currentPadding = update.padding ?? current?.padding ?? 4;

        const existing = await db
            .collection("qrcodes")
            .find({ code: { $regex: `^${escapeRegex(currentPrefix)}` } })
            .project({ code: 1 })
            .toArray();

        let maxExisting = 0;
        for (const doc of existing) {
            const numPart = (doc as any).code.slice(currentPrefix.length);
            const parsed = parseInt(numPart, 10);
            if (!isNaN(parsed) && parsed > maxExisting) maxExisting = parsed;
        }

        if (n < maxExisting) {
            return NextResponse.json(
                { error: `Não é possível definir lastNumber (${n}) abaixo do maior código existente (${maxExisting})` },
                { status: 400 }
            );
        }

        update.lastNumber = n;
    }

    const db = await getDb();
    const result = await db
        .collection<QrSettings>("settings")
        .findOneAndUpdate(
            { _id: "qr" as any },
            { $set: update },
            { returnDocument: "after" }
        );

    return NextResponse.json(result);
}

function escapeRegex(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}