import { ObjectId } from "mongodb";

export interface QrDoc {
    _id: ObjectId;
    code: string;
    companyName?: string;
    phone?: string;
    targetUrl?: string;
    active: boolean;
    scans: number;
    createdAt: Date;
    updatedAt: Date;
}

export type QrPublic = Omit<QrDoc, "_id"> & { _id: string };

export interface QrSettings {
    _id: "qr";
    prefix: string;
    padding: number;
    lastNumber: number;
}