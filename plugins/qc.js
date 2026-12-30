import {
    extractQuotedSenderInfo,
    fetchProfileAvatarBuffer,
    validateNoStickerEmoji,
    createQuoteCardBuffer,
    imageBufferToSticker,
    buildDefaultStickerPack,
    buildDefaultStickerAuthor
} from "../library/stickerHelper.js";

export default {
    command: ["qc", "quotely"],
    run: async ({ sock, msg, from, sender, pushName, args, config, reply }) => {
        const usedPrefix = config.prefix || ".";
        const rawInput = args.join(" ").trim();
        const quotedInfo = extractQuotedSenderInfo(msg, sock);

        const quoteText = rawInput || quotedInfo.quotedText;
        if (!quoteText) {
            await reply(
                `Ketik *${usedPrefix}qc teksnya* atau *reply* pesan teks lalu ketik *${usedPrefix}qc*.`
            );
            return;
        }

        const useQuotedSender = Boolean(quotedInfo.hasQuoted && !rawInput);
        const targetName = useQuotedSender
            ? quotedInfo.senderName
            : pushName || msg?.pushName || sock?.user?.name || "User";
        const targetJid = useQuotedSender
            ? quotedInfo.senderNum
                ? `${quotedInfo.senderNum}@s.whatsapp.net`
                : from
            : sender || from;

        try {
            validateNoStickerEmoji(quoteText, ".qc");
            validateNoStickerEmoji(targetName, ".qc");
        } catch (err) {
            await reply(
                `Error: ${err?.message || "Teks atau nama pada .qc tidak boleh mengandung emoji."}`
            );
            return;
        }

        try {
            const avatarBuffer = await fetchProfileAvatarBuffer(
                sock,
                targetJid,
                config.bannerPath
            );

            const qcPngBuffer = await createQuoteCardBuffer({
                text: quoteText,
                senderName: targetName,
                avatarBuffer
            });

            const finalSticker = await imageBufferToSticker(qcPngBuffer, {
                packname: buildDefaultStickerPack(config),
                author: buildDefaultStickerAuthor(config),
                fit: "cover",
                config
            });

            await reply({ sticker: finalSticker });
        } catch (err) {
            console.error("[SENNW] error qc:", err?.message || err);
            await reply("Gagal membuat quote card. Pastikan teks valid.");
        }
    }
};
