import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI!;
const dbName = process.env.MONGODB_DB || "qrredirect";

if (!uri) throw new Error("Defina MONGODB_URI nas variáveis de ambiente");

let cached = (globalThis as any)._mongoCache as {
    client: MongoClient | null;
    db: Db | null;
    promise: Promise<Db> | null;
    indexesReady: boolean;
};

if (!cached) {
    cached = (globalThis as any)._mongoCache = { client: null, db: null, promise: null, indexesReady: false };
}

export async function getDb(): Promise<Db> {
    if (cached.db && cached.indexesReady) return cached.db;

    if (!cached.promise) {
        const client = new MongoClient(uri, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
        });

        cached.promise = client.connect().then(async (c) => {
            const db = c.db(dbName);

            // Garante os índices apenas uma vez
            if (!cached.indexesReady) {
                await db.collection("qrcodes").createIndex({ code: 1 }, { unique: true });
                await db.collection("settings").updateOne(
                    { _id: "qr" as any },
                    { $setOnInsert: { prefix: "QR-", padding: 4, lastNumber: 0 } },
                    { upsert: true }
                );
                cached.indexesReady = true;
            }
            return db;
        });
    }

    try {
        const db = await cached.promise;
        cached.db = db;
        return db;
    } catch (e) {
        cached.promise = null;
        throw e;
    }
}