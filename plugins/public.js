function cleanDigits(value = "") {
    return String(value || "")
        .split("@")[0]
        .split(":")[0]
        .replace(/[^0-9]/g, "");
}

function isOwnerUser(sock, msg, sender, config, contextIsOwner) {
    if (contextIsOwner || msg?.key?.fromMe) return true;
    const senderNum = cleanDigits(sender);
    const cleanOwner = cleanDigits(config.ownerNumber);
    const botNum = cleanDigits(sock.user?.id);
    return Boolean(
        (cleanOwner && senderNum === cleanOwner) ||
        (botNum && senderNum === botNum)
    );
}

export default {
    command: ["public", "publik"],
    run: async ({ sock, msg, sender, isOwner, config, reply }) => {
        if (!isOwnerUser(sock, msg, sender, config, isOwner)) {
            await reply(
                [
                    "───────────────",
                    "*── A C C E S S  D E N I E D*",
                    "───────────────",
                    "» Fitur ini khusus untuk *Owner* bot."
                ].join("\n")
            );
            return;
        }

        if (config.mode === "public") {
            await reply("Bot sudah berada dalam mode *PUBLIC*.");
            return;
        }

        config.mode = "public";
        await reply(
            "Mode bot berhasil diubah menjadi *PUBLIC* (semua pengguna dapat menggunakan perintah)."
        );
    }
};
