function extractInviteCode(input = "") {
    const str = String(input || "").trim();
    if (!str) return "";
    const match = str.match(
        /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9_-]{10,})/i
    );
    if (match && match[1]) return match[1].trim();
    if (/^[A-Za-z0-9_-]{10,}$/.test(str)) return str;
    return "";
}

export default {
    command: ["cekidgc", "idgc", "cekidgrup"],
    run: async ({ sock, from, args, config, reply }) => {
        const usedPrefix = config.prefix || ".";
        const rawArg = args.join(" ").trim();
        const inviteCode = extractInviteCode(rawArg);

        if (inviteCode) {
            try {
                const info = await sock.groupGetInviteInfo(inviteCode);
                const gcJid = info?.id?.endsWith("@g.us")
                    ? info.id
                    : info?.id
                      ? `${info.id}@g.us`
                      : "-";

                await reply(
                    [
                        "───────────────",
                        "*── I N F O  G R U P*",
                        "───────────────",
                        `• *Nama:* ${info?.subject || "-"}`,
                        `• *ID Grup:* \`${gcJid}\``,
                        `• *Anggota:* ${info?.size ?? "-"}`,
                        `• *Dibuat:* ${
                            info?.creation
                                ? new Date(info.creation * 1000).toLocaleString(
                                      "id-ID",
                                      { timeZone: "Asia/Jakarta" }
                                  )
                                : "-"
                        }`
                    ].join("\n")
                );
                return;
            } catch (err) {
                console.error(
                    "[SENNW] error cekidgc (invite):",
                    err?.message || err
                );
                await reply(
                    "Gagal mengecek info grup dari link tersebut. Pastikan link valid atau bot tidak diblokir."
                );
                return;
            }
        }

        if (!String(from || "").endsWith("@g.us")) {
            await reply(
                `Perintah ini hanya bisa dipakai di dalam *grup*, atau kirim link grup: *${usedPrefix}cekidgc https://chat.whatsapp.com/kode*`
            );
            return;
        }

        try {
            let metadata = null;
            if (typeof sock.groupMetadata === "function") {
                metadata = await sock.groupMetadata(from);
            }

            const subject = metadata?.subject || "-";
            const memberCount = Array.isArray(metadata?.participants)
                ? metadata.participants.length
                : "-";

            await reply(
                [
                    "───────────────",
                    "*── I N F O  G R U P*",
                    "───────────────",
                    `• *Nama:* ${subject}`,
                    `• *ID Grup:* \`${from}\``,
                    `• *Anggota:* ${memberCount}`
                ].join("\n")
            );
        } catch (err) {
            console.error("[SENNW] error cekidgc:", err?.message || err);
            await reply(
                [
                    "───────────────",
                    "*── I N F O  G R U P*",
                    "───────────────",
                    `• *ID Grup:* \`${from}\``
                ].join("\n")
            );
        }
    }
};
