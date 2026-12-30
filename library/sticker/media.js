import fs from "fs";
import { downloadContentFromMessage } from "@whiskeysockets/baileys";
import { getSharp } from "./engines.js";
import {
    buildDefaultStickerPack,
    buildDefaultStickerAuthor,
    addExifToWebp
} from "./exif.js";

function cleanNumber(jid = "") {
    return String(jid || "")
        .split("@")[0]
        .split(":")[0]
        .replace(/[^0-9]/g, "");
}

function getMessageText(msgObj) {
    if (!msgObj?.message) return "";
    const m =
        msgObj.message.ephemeralMessage?.message ||
        msgObj.message.viewOnceMessage?.message ||
        msgObj.message;

    return (
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        ""
    ).trim();
}

export function extractTargetImageMessage(msg) {
    const m =
        msg?.message?.ephemeralMessage?.message ||
        msg?.message?.viewOnceMessage?.message ||
        msg?.message;
    if (!m) return null;

    if (m.imageMessage) return m.imageMessage;

    const quoted =
        m.extendedTextMessage?.contextInfo?.quotedMessage ||
        m.imageMessage?.contextInfo?.quotedMessage;

    const q =
        quoted?.ephemeralMessage?.message ||
        quoted?.viewOnceMessage?.message ||
        quoted;
    if (q?.imageMessage) return q.imageMessage;

    return null;
}

export async function downloadImageBuffer(imageMsg) {
    const stream = await downloadContentFromMessage(imageMsg, "image");
    const chunks = [];
    for await (const chunk of stream) {
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

export async function imageBufferToSticker(imgBuffer, options = {}) {
    const sharp = await getSharp();
    const packname =
        options.packname || buildDefaultStickerPack(options.config);
    const author = options.author || buildDefaultStickerAuthor(options.config);

    const webpBuffer = await sharp(imgBuffer)
        .resize(512, 512, {
            fit: options.fit || "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .webp({ quality: 85 })
        .toBuffer();

    return addExifToWebp(webpBuffer, packname, author);
}

export function extractQuotedSenderInfo(msg, sock) {
    const m =
        msg?.message?.ephemeralMessage?.message ||
        msg?.message?.viewOnceMessage?.message ||
        msg?.message;

    const contextInfo =
        m?.extendedTextMessage?.contextInfo ||
        m?.imageMessage?.contextInfo ||
        m?.videoMessage?.contextInfo ||
        null;

    const quotedMsg = contextInfo?.quotedMessage;
    const quotedText = quotedMsg ? getMessageText({ message: quotedMsg }) : "";

    const rawParticipant =
        contextInfo?.participant ||
        msg?.key?.participant ||
        msg?.key?.remoteJid ||
        "";
    const senderNum = cleanNumber(rawParticipant);
    const pushName =
        msg?.pushName ||
        (senderNum ? `+${senderNum}` : sock?.user?.name || "User");

    return {
        hasQuoted: Boolean(quotedMsg),
        quotedText: (quotedText || "").trim(),
        senderName: pushName,
        senderNum
    };
}

export async function fetchProfileAvatarBuffer(
    sock,
    jid = "",
    fallbackPath = ""
) {
    if (sock && typeof sock.profilePictureUrl === "function" && jid) {
        try {
            const url = await sock.profilePictureUrl(jid, "image");
            if (url) {
                const res = await fetch(url);
                if (res.ok) {
                    const arrBuf = await res.arrayBuffer();
                    return Buffer.from(arrBuf);
                }
            }
        } catch {}
    }

    if (fallbackPath && fs.existsSync(fallbackPath)) {
        return fs.readFileSync(fallbackPath);
    }

    return null;
}
