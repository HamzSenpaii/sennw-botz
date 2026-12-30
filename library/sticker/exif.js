import fs from "fs";
import path from "path";
import os from "os";
import webpmux from "node-webpmux";

const { Image } = webpmux;

function formatVersion(version = "1.0.0") {
    const clean = String(version || "1.0.0")
        .trim()
        .replace(/^v+/i, "");
    return `v${clean || "1.0.0"}`;
}

export function buildDefaultStickerPack(config = {}) {
    const botName = String(config.botName || "sennw-botz").trim();
    const ver = formatVersion(config.botVersion || "1.0.0");
    return `${botName} • ${ver}`;
}

export function buildDefaultStickerAuthor(config = {}) {
    return String(config.ownerName || "Sennw").trim();
}

export function buildDefaultStickerMeta(config = {}) {
    const botName = String(config.botName || "sennw-botz").trim();
    const ownerName = String(config.ownerName || "Sennw").trim();
    const ver = formatVersion(config.botVersion || "1.0.0");
    return `${botName} • ${ownerName} • ${ver}`;
}

function createExifBuffer(packname, author) {
    const json = {
        "sticker-pack-id": "sennw.botz.sticker",
        "sticker-pack-name": packname,
        "sticker-pack-publisher": author,
        emojis: []
    };

    const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
        0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ]);

    const exif = Buffer.concat([exifAttr, jsonBuffer]);
    exif.writeUIntLE(jsonBuffer.length, 14, 4);
    return exif;
}

export async function addExifToWebp(webpBuffer, packname, author) {
    const tmpIn = path.join(
        os.tmpdir(),
        `sennw-in-${Date.now()}-${Math.random().toString(36).slice(2)}.webp`
    );
    const tmpOut = path.join(
        os.tmpdir(),
        `sennw-out-${Date.now()}-${Math.random().toString(36).slice(2)}.webp`
    );

    try {
        fs.writeFileSync(tmpIn, webpBuffer);
        const img = new Image();
        await img.load(tmpIn);
        img.exif = createExifBuffer(packname, author);
        await img.save(tmpOut);
        return fs.readFileSync(tmpOut);
    } finally {
        if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
        if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    }
}
