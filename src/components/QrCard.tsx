"use client";

import { forwardRef } from "react";

type Props = {
    id: string;
    code: string;
    companyName?: string;
    phone?: string;
    compact?: boolean;
    a6?: boolean;
};

const QrCard = forwardRef<HTMLDivElement, Props>(function QrCard(
    { id, code, companyName, phone, compact, a6 },
    ref
) {
    return (
        <div
            ref={ref}
            className={`qr-card bg-white text-black flex flex-col items-center justify-center text-center ${a6
                    ? "w-[105mm] h-[148mm] p-[8mm]"
                    : compact
                        ? "p-2 rounded-lg border border-gray-300"
                        : "p-4 rounded-2xl border-2 border-gray-200 shadow"
                }`}
        >
            {/* Wrapper da imagem para controlar a aproximação sem afetar a quiet zone */}
            <div
                className={`overflow-hidden flex items-center justify-center ${a6 ? "w-[65mm] h-[65mm] mb-2" : compact ? "w-36 h-36 mb-1" : "w-[280px] h-[280px] mb-2"
                    }`}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={`/api/qrcodes/${id}/qr`}
                    alt={`QR ${code}`}
                    className={`w-full h-full object-contain ${compact ? "scale-105" : "scale-110"}`}
                    style={{ imageRendering: "pixelated" }}
                />
            </div>

            {/* Nome do arquivo colado no QR Code */}
            <p className={`font-bold text-black ${a6 ? "text-2xl" : compact ? "text-sm" : "text-2xl"}`}>
                {code}
            </p>

            {/* Frase de instrução (só no cartão normal, não no A6 de display) */}
            {!compact && !a6 && (
                <p className="text-xs text-gray-500 mt-1">Aponte a câmera do celular</p>
            )}

            {/* Espaço reservado para o vínculo (Empresa e Telefone) */}
            <div className={`flex flex-col items-center ${a6 ? "mt-3" : compact ? "mt-1" : "mt-4"}`}>
                {companyName && (
                    <p className={`font-bold ${a6 ? "text-lg" : compact ? "text-xs" : "text-lg"}`}>
                        {companyName}
                    </p>
                )}

                {phone && (
                    <p className={`text-gray-600 ${a6 ? "text-sm" : compact ? "text-[10px]" : "text-sm"}`}>
                        {phone}
                    </p>
                )}
            </div>
        </div>
    );
});

export default QrCard;