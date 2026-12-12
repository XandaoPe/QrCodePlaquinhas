import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI!;
const dbName = process.env.MONGODB_DB || "qrredirect";

if (!uri) throw new Error("Defina MONGODB_URI");

let cached = (global as any)._mongoCache as {
    client: MongoClient | null;
    db: Db | null;
    indexesReady: boolean;
};

if (!cached) cached = (global as any)._mongoCache = { client: null, db: null, indexesReady: false };

export async function getDb(): Promise<Db> {
    if (cached.db && cached.indexesReady) return cached.db;

    if (!cached.db) {
        const client = new MongoClient(uri, { maxPoolSize: 10 });
        await client.connect();
        cached.client = client;
        cached.db = client.db(dbName);
    }

    if (!cached.indexesReady) {
        // Índice único em code — garante impossibilidade de duplicidade mesmo em race
        await cached.db.collection("qrcodes").createIndex({ code: 1 }, { unique: true });
        // Garante doc de settings
        await cached.db.collection("settings").updateOne(
            { _id: "qr" as any },
            { $setOnInsert: { prefix: "QR-", padding: 4, lastNumber: 0 } },
            { upsert: true }
        );
        cached.indexesReady = true;
    }

    return cached.db;
}