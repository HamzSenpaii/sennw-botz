import { getJimp, getCachedFont } from "./engines.js";
import {
    MAX_BRAT_TEXT_LENGTH,
    validateNoStickerEmoji,
    validateNoMemeEmoji
} from "./validators.js";

function makeCircularAvatar(Jimp, rawImg, diameter = 92) {
    const avatar =
        typeof rawImg.cover === "function"
            ? rawImg.cover({ w: diameter, h: diameter })
            : rawImg.resize(diameter, diameter);
    const radius = diameter / 2;
    const center = radius - 0.5;

    avatar.scan(0, 0, diameter, diameter, (x, y, idx) => {
        const dx = x - center;
        const dy = y - center;
        if (Math.sqrt(dx * dx + dy * dy) > radius) {
            avatar.bitmap.data[idx + 3] = 0;
        }
    });

    return avatar;
}

function createRoundedRect(Jimp, { width, height, color, radius = 16 }) {
    const rect = new Jimp({ width, height, color });
    const r = Math.max(
        0,
        Math.min(radius, Math.floor(width / 2), Math.floor(height / 2))
    );
    if (r === 0) return rect;

    rect.scan(0, 0, width, height, (x, y, idx) => {
        let cornerX = null;
        let cornerY = null;

        if (x < r && y < r) {
            cornerX = r - 0.5;
            cornerY = r - 0.5;
        } else if (x >= width - r && y < r) {
            cornerX = width - r - 0.5;
            cornerY = r - 0.5;
        } else if (x < r && y >= height - r) {
            cornerX = r - 0.5;
            cornerY = height - r - 0.5;
        } else if (x >= width - r && y >= height - r) {
            cornerX = width - r - 0.5;
            cornerY = height - r - 0.5;
        }

        if (cornerX !== null && cornerY !== null) {
            const dx = x - cornerX;
            const dy = y - cornerY;
            if (Math.sqrt(dx * dx + dy * dy) > r) {
                rect.bitmap.data[idx + 3] = 0;
            }
        }
    });

    return rect;
}

export async function createMemeImageBuffer(
    imgBuffer,
    topText = "",
    bottomText = ""
) {
    validateNoMemeEmoji(topText);
    validateNoMemeEmoji(bottomText);

    const { Jimp, HorizontalAlign, VerticalAlign, fonts } = await getJimp();
    const image = await Jimp.read(imgBuffer);

    const size = 512;
    if (typeof image.cover === "function") {
        image.cover({ w: size, h: size });
    } else {
        image.resize(size, size);
    }

    const white64 = await getCachedFont(fonts.SANS_64_WHITE);
    const black64 = await getCachedFont(fonts.SANS_64_BLACK);
    const white32 = await getCachedFont(fonts.SANS_32_WHITE);
    const black32 = await getCachedFont(fonts.SANS_32_BLACK);

    const drawOutlinedCentered = (raw, yStart, boxHeight, verticalAlign) => {
        const clean = String(raw || "").trim();
        if (!clean) return;

        const useLarge = clean.length <= 36;
        const whiteFont = (useLarge ? white64 : white32) || white32 || white64;
        const blackFont = (useLarge ? black64 : black32) || black32 || black64;
        if (!whiteFont || !blackFont) return;

        const outlineOffset = useLarge ? 3 : 2;
        const xMargin = 8;
        const boxWidth = size - xMargin * 2;

        const offsets = [
            [-outlineOffset, -outlineOffset],
            [0, -outlineOffset],
            [outlineOffset, -outlineOffset],
            [-outlineOffset, 0],
            [outlineOffset, 0],
            [-outlineOffset, outlineOffset],
            [0, outlineOffset],
            [outlineOffset, outlineOffset]
        ];

        for (const [ox, oy] of offsets) {
            image.print({
                font: blackFont,
                x: xMargin + ox,
                y: yStart + oy,
                maxWidth: boxWidth,
                maxHeight: boxHeight,
                text: {
                    text: clean,
                    alignmentX: HorizontalAlign.CENTER,
                    alignmentY: verticalAlign
                }
            });
        }

        image.print({
            font: whiteFont,
            x: xMargin,
            y: yStart,
            maxWidth: boxWidth,
            maxHeight: boxHeight,
            text: {
                text: clean,
                alignmentX: HorizontalAlign.CENTER,
                alignmentY: verticalAlign
            }
        });
    };

    if (topText) {
        const topHeight = topText.trim().length <= 36 ? 204 : 120;
        drawOutlinedCentered(topText, 8, topHeight, VerticalAlign.TOP);
    }

    if (bottomText) {
        const bottomHeight = bottomText.trim().length <= 36 ? 204 : 120;
        const bottomY = size - bottomHeight - 8;
        drawOutlinedCentered(
            bottomText,
            bottomY,
            bottomHeight,
            VerticalAlign.BOTTOM
        );
    }

    return await image.getBuffer("image/png");
}

export async function createBratImageBuffer(rawText = "") {
    validateNoStickerEmoji(rawText, ".brat");

    const clean = String(rawText || "")
        .trim()
        .toLowerCase();
    if (!clean) {
        const err = new Error("Teks untuk fitur brat tidak boleh kosong.");
        err.code = "BRAT_EMPTY_TEXT";
        throw err;
    }

    if (clean.length > MAX_BRAT_TEXT_LENGTH) {
        const err = new Error(
            `Teks terlalu panjang (maksimal ${MAX_BRAT_TEXT_LENGTH} karakter).`
        );
        err.code = "BRAT_TEXT_TOO_LONG";
        throw err;
    }

    const { Jimp, HorizontalAlign, VerticalAlign, fonts } = await getJimp();
    const size = 512;
    const whiteBg = 0xffffffff;

    const workSize = clean.length <= 45 ? 256 : 300;
    const workImage = new Jimp({
        width: workSize,
        height: workSize,
        color: whiteBg
    });

    const fontSrc = fonts.SANS_32_BLACK || fonts.SANS_64_BLACK;
    const font = await getCachedFont(fontSrc);
    const words = clean.split(/\s+/);
    const lines = [];
    let currentLine = "";
    const maxCharsPerLine =
        clean.length <= 25 ? 10 : clean.length <= 50 ? 14 : 18;

    for (let i = 0; i < words.length; i++) {
        const word = words[i];

        if (word.length > maxCharsPerLine) {
            if (currentLine) {
                lines.push(currentLine);
                currentLine = "";
            }
            for (let j = 0; j < word.length; j += maxCharsPerLine) {
                lines.push(word.slice(j, j + maxCharsPerLine));
            }
            continue;
        }

        const forceBreak =
            currentLine &&
            ((word.length >= 6 && currentLine.length >= 4) ||
                (i > 0 && i % 3 === 0));

        if (forceBreak) {
            lines.push(currentLine);
            currentLine = word;
            continue;
        }

        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (candidate.length <= maxCharsPerLine) {
            currentLine = candidate;
        } else {
            if (currentLine) lines.push(currentLine);
            currentLine = word;
        }
    }
    if (currentLine) lines.push(currentLine);

    const styledLines = lines.map((line, idx) => {
        const parts = line.split(" ");
        if (parts.length === 2 && (idx + words.length) % 2 === 0) {
            return `${parts[0]}    ${parts[1]}`;
        }
        return line;
    });

    const padX = 6;
    const padY = 6;
    const lineHeight = 32;
    const neededHeight = styledLines.length * lineHeight;
    const effectiveLineHeight =
        neededHeight > workSize - padY * 2 && styledLines.length > 1
            ? Math.max(
                  26,
                  Math.floor((workSize - padY * 2) / styledLines.length)
              )
            : lineHeight;

    const totalTextHeight = styledLines.length * effectiveLineHeight;
    const startY = Math.max(padY, Math.floor((workSize - totalTextHeight) / 2));

    let yPos = startY;
    for (const line of styledLines) {
        workImage.print({
            font,
            x: padX,
            y: yPos,
            maxWidth: workSize - padX * 2,
            maxHeight: effectiveLineHeight + 6,
            text: {
                text: line,
                alignmentX: HorizontalAlign.LEFT,
                alignmentY: VerticalAlign.TOP
            }
        });
        yPos += effectiveLineHeight;
    }

    const image =
        typeof workImage.cover === "function"
            ? workImage.cover({ w: size, h: size })
            : workImage.resize(size, size);

    try {
        if (typeof image.blur === "function") {
            image.blur(1);
        }
    } catch {}

    return await image.getBuffer("image/png");
}

export async function createQuoteCardBuffer({
    text = "",
    senderName = "User",
    avatarBuffer = null
}) {
    validateNoStickerEmoji(text, ".qc");
    validateNoStickerEmoji(senderName, ".qc");

    const cleanText = String(text || "").trim();
    if (!cleanText) {
        const err = new Error("Teks untuk fitur qc tidak boleh kosong.");
        err.code = "QC_EMPTY_TEXT";
        throw err;
    }

    const { Jimp, HorizontalAlign, VerticalAlign, fonts } = await getJimp();
    const size = 512;
    const bgColor = 0x18191aff;
    const bubbleColor = 0xf0f2f5ff;
    const nameBadgeColor = 0xe4e6ebff;
    const image = new Jimp({ width: size, height: size, color: bgColor });

    const avatarSize = 92;
    const avatarX = 18;
    const bubbleX = avatarX + avatarSize + 12;
    const bubbleW = size - bubbleX - 18;

    const fontSrc = fonts.SANS_32_BLACK || fonts.SANS_64_BLACK;
    const font32 = await getCachedFont(fontSrc);

    const cleanUsername = String(senderName || "User")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 18);

    const words = cleanText.split(/\s+/);
    const lines = [];
    let currentLine = "";
    const maxCharsPerLine = 19;

    for (const word of words) {
        if (word.length > maxCharsPerLine) {
            if (currentLine) {
                lines.push(currentLine);
                currentLine = "";
            }
            for (let i = 0; i < word.length; i += maxCharsPerLine) {
                lines.push(word.slice(i, i + maxCharsPerLine));
            }
            continue;
        }

        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (candidate.length <= maxCharsPerLine) {
            currentLine = candidate;
        } else {
            if (currentLine) lines.push(currentLine);
            currentLine = word;
        }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = 36;
    const nameBoxH = 44;
    const nameGap = 12;
    const padTop = 14;
    const padBottom = 18;
    const maxTextAreaH = size - 64 - padTop - padBottom - nameBoxH - nameGap;
    const maxLines = Math.max(1, Math.floor(maxTextAreaH / lineHeight));
    const visibleLines = lines.slice(0, maxLines);

    const bubbleH = Math.max(
        132,
        padTop +
            nameBoxH +
            nameGap +
            visibleLines.length * lineHeight +
            padBottom
    );
    const bubbleY = Math.max(
        24,
        Math.min(size - bubbleH - 24, Math.floor((size - bubbleH) / 2))
    );

    const bubble = createRoundedRect(Jimp, {
        width: bubbleW,
        height: bubbleH,
        color: bubbleColor,
        radius: 24
    });
    image.composite(bubble, bubbleX, bubbleY);

    const nameBoxX = bubbleX + 12;
    const nameBoxY = bubbleY + padTop;
    const nameBoxW = Math.min(
        bubbleW - 24,
        Math.max(120, cleanUsername.length * 17 + 24)
    );
    const nameBadge = createRoundedRect(Jimp, {
        width: nameBoxW,
        height: nameBoxH,
        color: nameBadgeColor,
        radius: 14
    });
    image.composite(nameBadge, nameBoxX, nameBoxY);

    const avatarY = Math.min(size - avatarSize - 18, Math.max(18, bubbleY));

    let circularAvatar;
    if (avatarBuffer && Buffer.isBuffer(avatarBuffer)) {
        try {
            const rawAvatar = await Jimp.read(avatarBuffer);
            circularAvatar = makeCircularAvatar(Jimp, rawAvatar, avatarSize);
        } catch {
            circularAvatar = null;
        }
    }

    if (!circularAvatar) {
        const placeholder = new Jimp({
            width: avatarSize,
            height: avatarSize,
            color: 0xd0d5ddff
        });
        circularAvatar = makeCircularAvatar(Jimp, placeholder, avatarSize);
    }

    image.composite(circularAvatar, avatarX, avatarY);

    image.print({
        font: font32,
        x: nameBoxX + 10,
        y: nameBoxY + 4,
        maxWidth: nameBoxW - 20,
        maxHeight: 38,
        text: {
            text: cleanUsername,
            alignmentX: HorizontalAlign.LEFT,
            alignmentY: VerticalAlign.TOP
        }
    });

    let yText = nameBoxY + nameBoxH + nameGap;
    for (const line of visibleLines) {
        image.print({
            font: font32,
            x: bubbleX + 14,
            y: yText,
            maxWidth: bubbleW - 28,
            maxHeight: lineHeight + 6,
            text: {
                text: line,
                alignmentX: HorizontalAlign.LEFT,
                alignmentY: VerticalAlign.TOP
            }
        });
        yText += lineHeight;
    }

    return await image.getBuffer("image/png");
}
