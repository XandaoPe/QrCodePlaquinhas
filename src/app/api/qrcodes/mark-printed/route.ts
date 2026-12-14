import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import { ObjectId } from "mongodb";
import type { QrDoc } from "@/lib/types";

export async function POST(req: NextRequest) {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

    const { ids, layout } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
        return NextResponse.json({ error: "IDs inválidos" }, { status: 400 });
    }

    const validLayouts = ["google", "instagram", "facebook", "whatsapp"];
    if (!validLayouts.includes(layout)) {
        return NextResponse.json({ error: "Layout inválido" }, { status: 400 });
    }

    const db = await getDb();
    const objectIds = ids.map((id: string) => new ObjectId(id));

    await db.collection<QrDoc>("qrcodes").updateMany(
        { _id: { $in: objectIds } },
        {
            $set: {
                printedLayout: layout,
                updatedAt: new Date(),
            },
        }
    );

    return NextResponse.json({ ok: true });
}