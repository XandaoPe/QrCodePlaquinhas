import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import { ObjectId } from "mongodb";
import QRCode from "qrcode";
import type { QrDoc } from "@/lib/types";

export async function GET(
    req: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

    const { id } = await ctx.params;
    if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const db = await getDb();
    const item = await db
        .collection<QrDoc>("qrcodes")
        .findOne({ _id: new ObjectId(id) });

    if (!item) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

    const origin = req.nextUrl.origin;
    const redirectUrl = `${origin}/r/${item.code}`;

    const png = await QRCode.toBuffer(redirectUrl, {
        type: "png",
        width: 800,
        margin: 4,
        errorCorrectionLevel: "H",
    });

    return new NextResponse(new Uint8Array(png), {
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
        },
    });
}