"use client";

import { forwardRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

export type QrExportItem = {
    _id: string;
    code: string;
};

type Props = {
    layout: "google" | "instagram" | "facebook" | "whatsapp";
    items: QrExportItem[];
};

const CELL_W = "96mm";
const CELL_H = "148mm";

const ExportLayoutA4 = forwardRef<HTMLDivElement, Props>(function ExportLayoutA4(
    { layout, items },
    ref
) {
    // Garante 4 posições
    const cells = [...items, null, null, null].slice(0, 4);

    return (
        <div
            ref={ref}
            className="export-sheet bg-white"
            style={{
                width: "210mm",
                height: "297mm",
                display: "grid",
                gridTemplateColumns: `repeat(2, ${CELL_W})`,
                gridTemplateRows: `repeat(2, ${CELL_H})`,
                // Centraliza o grid de 192mm dentro dos 210mm (9mm de cada lado)
                justifyContent: "center",
                alignContent: "center",
                padding: 0,
                gap: 0,
                margin: 0,
                boxSizing: "border-box",
                backgroundColor: "#ffffff",
                overflow: "hidden",
            }}
        >
            {cells.map((item, idx) => (
                <div
                    key={idx}
                    style={{
                        position: "relative",
                        width: CELL_W,
                        height: CELL_H,
                        overflow: "hidden",
                        backgroundColor: "#ffffff",
                        boxSizing: "border-box",
                    }}
                >
                    {/* Imagem de fundo do layout escolhido */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={`/${layout}.png`}
                        alt={layout}
                        style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            // "fill" ocupa exatamente a célula 96x148mm.
                            // Se a imagem estiver em 1134x1748px (9,6x14,8cm @300dpi),
                            // não há distorção perceptível.
                            objectFit: "fill",
                        }}
                    />

                    {/* Bloco do QR Code + código abaixo, posicionado no canto inferior direito */}
                    {item && (
                        <div
                            style={{
                                position: "absolute",
                                bottom: "7%",
                                right: "6%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                backgroundColor: "#ffffff",
                                padding: "5px 6px",
                                borderRadius: "8px",
                                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                            }}
                        >
                            <QRCodeCanvas
                                value={`${typeof window !== "undefined" ? window.location.origin : ""}/r/${item.code}`}
                                size={170}
                                level="H"
                            />
                            <span
                                style={{
                                    marginTop: "3px",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    color: "#000000",
                                    lineHeight: 1,
                                    letterSpacing: "0.5px",
                                }}
                            >
                                {item.code}
                            </span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
});

export default ExportLayoutA4;