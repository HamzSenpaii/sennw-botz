import {
    extractTargetImageMessage,
    downloadImageBuffer,
    imageBufferToSticker,
    buildDefaultStickerPack,
    buildDefaultStickerAuthor
} from "../library/stickerHelper.js";

export default {
    command: ["sticker", "s", "stiker"],
    run: async ({ msg, args, config, reply }) => {
        const targetImage = extractTargetImageMessage(msg);
        if (!targetImage) {
            await reply(
                "Kirim gambar dengan caption *.sticker* atau *reply* gambar yang ingin dijadikan stiker."
            );
            return;
        }

        const rawText = args.join(" ").trim();
        const [customPack, customAuthor] = rawText
            .split("|")
            .map(v => v?.trim());

        try {
            const imgBuffer = await downloadImageBuffer(targetImage);
            const stickerBuffer = await imageBufferToSticker(imgBuffer, {
                packname: customPack || buildDefaultStickerPack(config),
                author: customAuthor || buildDefaultStickerAuthor(config),
                config
            });

            await reply({ sticker: stickerBuffer });
        } catch (err) {
            console.error("[SENNW] error sticker:", err?.message || err);
            await reply(
                "Gagal membuat stiker. Pastikan media yang dikirim berupa gambar valid."
            );
        }
    }
};
