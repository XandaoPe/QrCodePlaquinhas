import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSessionEmail } from "@/lib/auth";
import type { QrDoc } from "@/lib/types";

async function guard() {
    const email = await getSessionEmail();
    if (!email) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    return null;
}

export async function GET() {
    const g = await guard();
    if (g) return g;

    const db = await getDb();
    const items = await db
        .collection<QrDoc>("qrcodes")
        .find()
        .sort({ createdAt: -1 })
        .toArray();

    return NextResponse.json(
        items.map(({ _id, ...rest }) => ({ _id: _id.toString(), ...rest }))
    );
}