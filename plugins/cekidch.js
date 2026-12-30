function parseChannelInput(input = "") {
    const str = String(input || "").trim();
    if (!str) return null;

    if (str.endsWith("@newsletter")) {
        return { type: "jid", value: str };
    }

    const match = str.match(
        /(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i
    );
    if (match && match[1]) {
        return { type: "invite", value: match[1].trim() };
    }

    if (/^[A-Za-z0-9_-]{8,}$/.test(str)) {
        return { type: "invite", value: str };
    }

    return null;
}

export default {
    command: ["cekidch", "idch", "cekidsaluran"],
    run: async ({ sock, args, config, reply }) => {
        const usedPrefix = config.prefix || ".";
        const rawArg = args.join(" ").trim();
        const parsed = parseChannelInput(rawArg);

        if (!parsed) {
            await reply(
                `Masukkan link atau ID saluran WhatsApp.\nContoh: *${usedPrefix}cekidch https://whatsapp.com/channel/0029VaXXXXXX*`
            );
            return;
        }

        try {
            if (typeof sock.newsletterMetadata !== "function") {
                await reply(
                    "Metode *newsletterMetadata* tidak tersedia pada versi Baileys yang dipakai."
                );
                return;
            }

            const meta = await sock.newsletterMetadata(
                parsed.type,
                parsed.value
            );
            const chId =
                meta?.id ||
                meta?.jid ||
                (parsed.type === "jid" ? parsed.value : "-");
            const chName =
                meta?.thread_metadata?.name?.text || meta?.name || "-";
            const subscribers =
                meta?.thread_metadata?.subscribers_count ??
                meta?.subscribers ??
                "-";
            const rawDesc =
                meta?.thread_metadata?.description?.text ||
                meta?.description ||
                "-";
            const description =
                rawDesc.length > 220 ? `${rawDesc.slice(0, 217)}...` : rawDesc;

            await reply(
                [
                    "───────────────",
                    "*── I N F O  C H A N N E L*",
                    "───────────────",
                    `• *Nama:* ${chName}`,
                    `• *ID Channel:* \`${chId}\``,
                    `• *Pengikut:* ${subscribers}`,
                    `• *Deskripsi:* ${description}`
                ].join("\n")
            );
        } catch (err) {
            console.error("[SENNW] error cekidch:", err?.message || err);
            await reply(
                "Gagal mengecek info saluran. Pastikan link atau ID saluran valid dan bersifat publik."
            );
        }
    }
};
