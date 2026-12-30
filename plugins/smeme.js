import {
    extractTargetImageMessage,
    downloadImageBuffer,
    parseMemeText,
    validateNoMemeEmoji,
    createMemeImageBuffer,
    imageBufferToSticker,
    buildDefaultStickerPack,
    buildDefaultStickerAuthor
} from "../library/stickerHelper.js";

export default {
    command: ["smeme", "stickermeme"],
    run: async ({ msg, args, config, reply }) => {
        const usedPrefix = config.prefix || ".";
        const targetImage = extractTargetImageMessage(msg);
        const argsText = args.join(" ").trim();

        if (!targetImage || !argsText) {
            await reply(
                `Kirim atau *reply* gambar dengan caption *${usedPrefix}smeme teks atas|teks bawah* atau *${usedPrefix}smeme teks bawah*.`
            );
            return;
        }

        const { topText, bottomText } = parseMemeText(argsText);

        try {
            validateNoMemeEmoji(topText);
            validateNoMemeEmoji(bottomText);
        } catch (err) {
            await reply(
                `Error: ${err?.message || "Tidak bisa memakai emoji pada .smeme."}`
            );
            return;
        }

        try {
            const mediaBuffer = await downloadImageBuffer(targetImage);
            const memePngBuffer = await createMemeImageBuffer(
                mediaBuffer,
                topText,
                bottomText
            );
            const finalSticker = await imageBufferToSticker(memePngBuffer, {
                packname: buildDefaultStickerPack(config),
                author: buildDefaultStickerAuthor(config),
                fit: "cover",
                config
            });

            await reply({ sticker: finalSticker });
        } catch (err) {
            console.error("[SENNW] error smeme:", err?.message || err);
            await reply(
                err?.message?.includes("emoji")
                    ? `Error: ${err.message}`
                    : "Gagal membuat meme stiker. Pastikan gambar dan teks valid."
            );
        }
    }
};
