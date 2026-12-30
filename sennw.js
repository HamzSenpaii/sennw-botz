import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { config } from "./config.js";

const plugins = new Map();
const botSentIds = new Set();
const jidNameCache = new Map();

function formatId(jid = "") {
    return jid.split("@")[0].split(":")[0] || "unknown";
}

function formatUserLabel(jid = "", pushName = "") {
    const id = formatId(jid);
    const cleanName = String(pushName || jidNameCache.get(jid) || id).trim();
    return `${id} (${cleanName})`;
}

function isOwnerMessage(sock, msg, senderJid, botConfig) {
    if (msg?.key?.fromMe) return true;

    const senderNum = formatId(senderJid);
    const cleanOwner = String(botConfig.ownerNumber || "").replace(
        /[^0-9]/g,
        ""
    );
    const botNum = sock.user?.id ? formatId(sock.user.id) : "";

    if (cleanOwner && senderNum === cleanOwner) return true;
    if (botNum && senderNum === botNum) return true;

    return false;
}

export async function sendBotMessage(
    sock,
    jid,
    content,
    sendOptions = null,
    targetName = ""
) {
    const payload = typeof content === "string" ? { text: content } : content;
    const options =
        sendOptions && typeof sendOptions === "object" && "key" in sendOptions
            ? { quoted: sendOptions }
            : sendOptions || {};

    const result = await sock.sendMessage(jid, payload, options);

    if (result?.key?.id) {
        botSentIds.add(result.key.id);
        if (botSentIds.size > 500) {
            const oldest = botSentIds.values().next().value;
            botSentIds.delete(oldest);
        }
    }

    const label = formatUserLabel(jid, targetName);
    console.log(`[SENNW] respon ke ${label}`);
    return result;
}

export async function loadPlugins() {
    plugins.clear();
    if (!fs.existsSync(config.pluginsDir)) return;

    const files = fs
        .readdirSync(config.pluginsDir)
        .filter(f => f.endsWith(".js"))
        .sort();

    for (const file of files) {
        const fullPath = path.join(config.pluginsDir, file);
        const moduleUrl = `${pathToFileURL(fullPath).href}?v=${Date.now()}`;
        try {
            const mod = await import(moduleUrl);
            const plugin = mod.default;
            if (
                plugin &&
                Array.isArray(plugin.command) &&
                typeof plugin.run === "function"
            ) {
                for (const cmd of plugin.command) {
                    plugins.set(cmd.toLowerCase(), plugin);
                }
            }
        } catch (err) {
            console.error(`[SENNW] gagal memuat ${file}:`, err?.message || err);
        }
    }

    console.log(`[SENNW] memuat ${files.length} file plugin.`);
}

function extractText(message) {
    if (!message) return "";
    const m =
        message.ephemeralMessage?.message ||
        message.viewOnceMessage?.message ||
        message;
    return (
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        ""
    ).trim();
}

export async function handleMessage(sock, msg) {
    if (msg?.key?.id && botSentIds.has(msg.key.id)) return;

    const from = msg.key.remoteJid;
    const botJid = sock.user?.id
        ? `${sock.user.id.split(":")[0]}@s.whatsapp.net`
        : "";
    const senderJid = msg.key.fromMe
        ? botJid || from
        : msg.key.participant || from;

    const senderName = msg.key.fromMe
        ? msg.pushName || sock.user?.name || config.botName
        : msg.pushName || jidNameCache.get(senderJid) || formatId(senderJid);

    if (senderJid && senderName && senderName !== formatId(senderJid)) {
        jidNameCache.set(senderJid, senderName);
    }

    const body = extractText(msg.message);
    if (!body) return;

    const senderLabel = formatUserLabel(senderJid, senderName);
    console.log(
        `[SENNW] pesan dari ${senderLabel}: ${body.replace(/\s+/g, " ")}`
    );

    if (!body.startsWith(config.prefix)) return;

    const args = body.slice(config.prefix.length).trim().split(/\s+/);
    const commandName = (args.shift() || "").toLowerCase();
    if (!commandName) return;

    const isOwner = isOwnerMessage(sock, msg, senderJid, config);
    if ((config.mode || "public").toLowerCase() === "self" && !isOwner) {
        return;
    }

    const plugin = plugins.get(commandName);
    if (!plugin) return;

    const targetName =
        senderName && senderName !== formatId(senderJid)
            ? senderName
            : jidNameCache.get(from) || "";

    const reply = (content, quoted = msg) =>
        sendBotMessage(sock, from, content, quoted, targetName);

    try {
        await plugin.run({
            sock,
            msg,
            from,
            sender: senderJid,
            pushName: senderName,
            isOwner,
            mode: config.mode || "public",
            args,
            command: commandName,
            config,
            reply
        });
    } catch (err) {
        console.error(
            `[SENNW] error command '${commandName}':`,
            err?.message || err
        );
    }
}
