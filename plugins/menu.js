import fs from "fs";

function cleanDigits(value = "") {
    return String(value || "")
        .split("@")[0]
        .split(":")[0]
        .replace(/[^0-9]/g, "");
}

function formatUptime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h}j ${m}m ${s}d`;
}

function formatDateLabel() {
    return new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(new Date());
}

function createOwnerContactQuoted(config, sock) {
    const rawOwner =
        cleanDigits(config.ownerNumber) ||
        cleanDigits(sock.user?.id) ||
        "6281234567890";
    const ownerJid = `${rawOwner}@s.whatsapp.net`;
    const ownerDisplayName = config.ownerName || "Owner";

    const vcard = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${ownerDisplayName}`,
        `ORG:${config.botName};`,
        `TEL;type=CELL;type=VOICE;waid=${rawOwner}:+${rawOwner}`,
        "END:VCARD"
    ].join("\n");

    return {
        key: {
            remoteJid: "0@s.whatsapp.net",
            fromMe: false,
            id: `SENNW-OWNER-${Date.now()}`,
            participant: "0@s.whatsapp.net"
        },
        message: {
            contactMessage: {
                displayName: ownerDisplayName,
                vcard
            }
        },
        pushName: ownerDisplayName,
        participant: ownerJid
    };
}

export default {
    command: ["menu", "help"],
    run: async ({
        sock,
        msg,
        sender,
        isOwner: contextIsOwner,
        mode,
        config,
        reply
    }) => {
        const botConfig = config;
        const usedPrefix = botConfig.prefix || ".";
        const botRuntime = formatUptime(process.uptime());
        const modeLabel = (mode || botConfig.mode || "public").toUpperCase();

        const cleanOwner = cleanDigits(botConfig.ownerNumber);
        const ownerNum = cleanOwner ? `+${cleanOwner}` : "";

        const senderNum = cleanDigits(sender);
        const botNum = cleanDigits(sock.user?.id);
        const isOwner = Boolean(
            contextIsOwner ||
            msg?.key?.fromMe ||
            (senderNum && cleanOwner && senderNum === cleanOwner) ||
            (senderNum && botNum && senderNum === botNum)
        );
        const userStatus = isOwner ? "Owner" : "User";
        const dateLabel = formatDateLabel();

        const menuText = [
            "───────────────",
            "*── I N F O R M A T I O N*",
            "───────────────",
            `» Botname : *${botConfig.botName}*`,
            `» Version : *${botConfig.botVersion || "1.0.0"}*`,
            `» Mode : *${modeLabel}*`,
            `» Creator : *${botConfig.ownerName || "Owner"}*${ownerNum ? ` (${ownerNum})` : ""}`,
            `» Uptime Bot : *${botRuntime}*`,
            `» Prefix : *${usedPrefix}*`,
            "",
            `• Your Status *(${userStatus})*`,
            "",
            "╭─ *HARI & TANGGAL*",
            `│ ${dateLabel}`,
            "╰────────────────────",
            "",
            "───────────────",
            "*── Mainmenu*",
            "───────────────",
            `\`• ${usedPrefix}menu\``,
            `\`• ${usedPrefix}ping\``,
            `\`• ${usedPrefix}sticker\``,
            `\`• ${usedPrefix}smeme\``,
            `\`• ${usedPrefix}brat\``,
            `\`• ${usedPrefix}qc\``,
            `\`• ${usedPrefix}cekidgc\``,
            `\`• ${usedPrefix}cekidch\``,
            "",
            "───────────────",
            "*── Ownermenu*",
            "───────────────",
            `\`• ${usedPrefix}self\``,
            `\`• ${usedPrefix}public\``
        ].join("\n");

        const ownerQuoted = createOwnerContactQuoted(botConfig, sock);

        if (botConfig.bannerPath && fs.existsSync(botConfig.bannerPath)) {
            await reply(
                {
                    image: fs.readFileSync(botConfig.bannerPath),
                    caption: menuText
                },
                { quoted: ownerQuoted }
            );
        } else {
            await reply(menuText, { quoted: ownerQuoted });
        }
    }
};
