"use client";

import { useState, useEffect } from "react";

type Props = {
    value: string;
    onChange: (val: string) => void;
};

const LINK_TYPES = [
    { id: "whatsapp", label: "WhatsApp", prefix: "https://wa.me/55", placeholder: "Ex: 11999999999" },
    { id: "instagram", label: "Instagram", prefix: "https://www.instagram.com/", placeholder: "Ex: @seu_perfil" },
    { id: "google", label: "Google (Avaliações)", prefix: "", placeholder: "Cole o link completo do Google" },
    { id: "pix", label: "Pix (Copia e Cola)", prefix: "", placeholder: "Cole o código Pix completo (000201...)" },
    { id: "outro", label: "Outro (Link Livre)", prefix: "", placeholder: "https://..." },
];

export default function UrlLinker({ value, onChange }: Props) {
    const [type, setType] = useState("whatsapp");
    const [variablePart, setVariablePart] = useState("");

    // Inicializa o campo variável se já houver um valor salvo
    useEffect(() => {
        if (!value) return;
        const found = LINK_TYPES.find((t) => t.prefix && value.startsWith(t.prefix));
        if (found) {
            setType(found.id);
            setVariablePart(value.replace(found.prefix, ""));
        } else if (value) {
            setType("outro");
            setVariablePart(value);
        }
    }, []); // Executa apenas na montagem

    function handleTypeChange(newType: string) {
        setType(newType);
        setVariablePart(""); // Limpa o campo ao trocar de tipo
        onChange("");
    }

    function handleVariableChange(val: string) {
        // Remove espaços e formatação do telefone para o WhatsApp
        const cleanVal = type === "whatsapp" ? val.replace(/\D/g, "") : val.replace(/^@/, "");
        setVariablePart(cleanVal);

        const selectedType = LINK_TYPES.find((t) => t.id === type);
        if (selectedType) {
            onChange(`${selectedType.prefix}${cleanVal}`);
        }
    }

    const currentType = LINK_TYPES.find((t) => t.id === type);

    return (
        <div className="space-y-3">
            <div>
                <label className="block text-sm mb-1 text-zinc-300">Tipo de Vínculo</label>
                <select
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full bg-[#09090b] border border-zinc-800 rounded px-3 py-2 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                    {LINK_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                </select>
            </div>

            <div>
                <label className="block text-sm mb-1 text-zinc-300">Dados do Cliente</label>
                <div className="flex items-center bg-[#09090b] border border-zinc-800 rounded overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all">
                    {currentType?.prefix && (
                        <span className="pl-3 pr-1 text-sm text-zinc-500 select-none bg-zinc-900/50 py-2">
                            {currentType.prefix}
                        </span>
                    )}
                    <input
                        value={variablePart}
                        onChange={(e) => handleVariableChange(e.target.value)}
                        placeholder={currentType?.placeholder}
                        className="w-full bg-transparent px-2 py-2 text-zinc-100 focus:outline-none"
                        required={type !== "outro" && type !== "pix"}
                    />
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                    URL final: <span className="text-indigo-400 break-all">{value || "Aguardando preenchimento..."}</span>
                </p>
            </div>
        </div>
    );
}