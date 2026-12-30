import {
    MAX_BRAT_TEXT_LENGTH,
    validateNoStickerEmoji,
    createBratImageBuffer,
    imageBufferToSticker,
    buildDefaultStickerPack,
    buildDefaultStickerAuthor
} from "../library/stickerHelper.js";

export default {
    command: ["brat"],
    run: async ({ args, config, reply }) => {
        const usedPrefix = config.prefix || ".";
        const bratText = args.join(" ").trim();

        if (!bratText) {
            await reply(
                `Masukkan teksnya. Contoh: *${usedPrefix}brat sennw botz*`
            );
            return;
        }

        if (bratText.length > MAX_BRAT_TEXT_LENGTH) {
            await reply(
                `Jangan terlalu panjang ya, maksimal *${MAX_BRAT_TEXT_LENGTH}* karakter supaya teksnya tetap rapi dan pas di stiker.`
            );
            return;
        }

        try {
            validateNoStickerEmoji(bratText, ".brat");
        } catch (err) {
            await reply(
                `Error: ${err?.message || "Teks pada .brat tidak boleh mengandung emoji."}`
            );
            return;
        }

        try {
            const bratPngBuffer = await createBratImageBuffer(bratText);
            const finalSticker = await imageBufferToSticker(bratPngBuffer, {
                packname: buildDefaultStickerPack(config),
                author: buildDefaultStickerAuthor(config),
                fit: "cover",
                config
            });

            await reply({ sticker: finalSticker });
        } catch (err) {
            console.error("[SENNW] error brat:", err?.message || err);
            await reply(
                err?.code === "BRAT_TEXT_TOO_LONG" ||
                    err?.message?.includes("emoji")
                    ? `Error: ${err.message}`
                    : "Gagal membuat stiker brat. Coba lagi dengan teks yang lebih singkat."
            );
        }
    }
};
