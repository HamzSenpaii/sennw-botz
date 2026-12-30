export const MAX_BRAT_TEXT_LENGTH = 120;

function isEmojiCodePoint(cp) {
    return (
        (cp >= 0x1f000 && cp <= 0x1faff) ||
        (cp >= 0x2600 && cp <= 0x27bf) ||
        (cp >= 0xfe00 && cp <= 0xfe0f) ||
        cp === 0x200d
    );
}

export function validateNoStickerEmoji(text = "", featureName = "fitur ini") {
    const str = String(text || "");
    for (const ch of str) {
        const cp = ch.codePointAt(0);
        if (cp && isEmojiCodePoint(cp)) {
            throw new Error(
                `Teks pada ${featureName} tidak boleh mengandung emoji.`
            );
        }
    }
    return true;
}

export function validateNoMemeEmoji(text = "") {
    return validateNoStickerEmoji(text, ".smeme");
}

export function parseMemeText(rawText = "") {
    const cleaned = String(rawText || "").trim();
    if (!cleaned) {
        return { topText: "", bottomText: "" };
    }

    if (cleaned.includes("|")) {
        const [left, right] = cleaned.split("|");
        return {
            topText: (left || "").trim(),
            bottomText: (right || "").trim()
        };
    }

    return {
        topText: "",
        bottomText: cleaned
    };
}
