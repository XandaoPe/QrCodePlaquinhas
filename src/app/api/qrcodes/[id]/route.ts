import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import { ObjectId } from "mongodb";
import type { QrDoc } from "@/lib/types";

async function guard() {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    return null;
}

export async function GET(
    _: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const g = await guard();
    if (g) return g;

    const { id } = await ctx.params;
    if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const db = await getDb();
    const item = await db
        .collection<QrDoc>("qrcodes")
        .findOne({ _id: new ObjectId(id) });

    if (!item) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

    return NextResponse.json({ ...item, _id: item._id.toString() });
}

export async function PATCH(
    req: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const g = await guard();
    if (g) return g;

    const { id } = await ctx.params;
    if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const body = await req.json();
    const allowed = ["companyName", "phone", "targetUrl", "active"] as const;
    const update: Record<string, unknown> = { updatedAt: new Date() };

    for (const k of allowed) {
        if (k in body) {
            const v = (body as any)[k];
            if (k === "targetUrl" && v !== "" && v !== null && v !== undefined) {
                // Se começar com 000201, é um código Pix (Copia e Cola) e deve ser aceito sem ser uma URL válida
                if (!v.startsWith("000201")) {
                    try {
                        new URL(v);
                    } catch {
                        return NextResponse.json({ error: "URL inválida" }, { status: 400 });
                    }
                }
            }
            // permitir limpar campos opcionais (string vazia → undefined)
            if (typeof v === "string" && v.trim() === "" && k !== "active") {
                update[k] = undefined;
            } else {
                update[k] = v;
            }
        }
    }

    const db = await getDb();
    const result = await db
        .collection<QrDoc>("qrcodes")
        .findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: update },
            { returnDocument: "after" }
        );

    if (!result) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

    return NextResponse.json({ ...result, _id: result._id.toString() });
}

export async function DELETE(
    _: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const g = await guard();
    if (g) return g;

    const { id } = await ctx.params;
    if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const db = await getDb();
    await db.collection<QrDoc>("qrcodes").deleteOne({ _id: new ObjectId(id) });

    return NextResponse.json({ ok: true });
}