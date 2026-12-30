import {
    makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} from "@whiskeysockets/baileys";
import pino from "pino";
import fs from "fs";
import path from "path";
import { config } from "./config.js";
import { handleMessage, loadPlugins } from "./sennw.js";

if (!fs.existsSync(config.sessionDir))
    fs.mkdirSync(config.sessionDir, { recursive: true });
if (!fs.existsSync(config.pluginsDir))
    fs.mkdirSync(config.pluginsDir, { recursive: true });
if (!fs.existsSync(path.dirname(config.bannerPath))) {
    fs.mkdirSync(path.dirname(config.bannerPath), { recursive: true });
}

let isRequestingPairing = false;

function printStatusBox(headerTitle, lines) {
    const cleanTitle = ` ${headerTitle.trim()} `;
    const innerWidth = Math.max(
        cleanTitle.length + 4,
        ...lines.map(l => l.length + 4)
    );
    const padLeft = Math.floor((innerWidth - cleanTitle.length) / 2);

    const top = `┌${"─".repeat(innerWidth)}┐`;
    const title = `│${" ".repeat(padLeft)}${cleanTitle}${" ".repeat(innerWidth - cleanTitle.length - padLeft)}│`;
    const sep = `├${"─".repeat(innerWidth)}┤`;
    const body = lines
        .map(line => `│  ${line.padEnd(innerWidth - 2, " ")}│`)
        .join("\n");
    const bottom = `└${"─".repeat(innerWidth)}┘`;

    console.log(`\n${top}\n${title}\n${sep}\n${body}\n${bottom}\n`);
}

function printPairingBox(phoneNumber, code) {
    const formattedCode = code?.match(/.{1,4}/g)?.join("-") || code;
    printStatusBox("WHATSAPP PAIRING CODE", [
        `BOT    : ${config.botName}`,
        `NOMOR  : ${phoneNumber}`,
        `KODE   : ${formattedCode}`
    ]);
}

async function startBot() {
    try {
        const { state, saveCreds } = await useMultiFileAuthState(
            config.sessionDir
        );
        const { version } = await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            logger: pino({ level: config.logLevel }),
            auth: state,
            printQRInTerminal: !config.usePairingCode,
            browser: ["Ubuntu", "Chrome", "20.0.04"],
            markOnlineOnConnect: true,
            syncFullHistory: false,
            getMessage: async () => undefined
        });

        if (
            config.usePairingCode &&
            !sock.authState.creds.registered &&
            !isRequestingPairing
        ) {
            isRequestingPairing = true;
            const phoneNumber = String(config.pairingNumber || "").replace(
                /[^0-9]/g,
                ""
            );

            if (!phoneNumber || phoneNumber.length < 8) {
                console.error(
                    "[SENNW] pairingNumber di config.js belum valid. Contoh: 6281234567890"
                );
                isRequestingPairing = false;
            } else {
                setTimeout(async () => {
                    try {
                        const code = await sock.requestPairingCode(phoneNumber);
                        printPairingBox(phoneNumber, code);
                    } catch (err) {
                        console.error(
                            "[SENNW] gagal meminta pairing code:",
                            err?.message || err
                        );
                    } finally {
                        isRequestingPairing = false;
                    }
                }, 3000);
            }
        }

        sock.ev.on("creds.update", saveCreds);

        sock.ev.on("connection.update", async update => {
            const { connection, lastDisconnect } = update;

            if (connection === "connecting") {
                console.log("[SENNW] menghubungkan ke WhatsApp...");
            }

            if (connection === "open") {
                isRequestingPairing = false;
                const botNumber = sock.user?.id?.split(":")[0] || "Bot";
                printStatusBox("BOT TERHUBUNG", [
                    `BOT    : ${config.botName}`,
                    `NOMOR  : ${botNumber}`,
                    `STATUS : ONLINE / SIAP`
                ]);
            }

            if (connection === "close") {
                isRequestingPairing = false;
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const shouldReconnect =
                    statusCode !== DisconnectReason.loggedOut;

                if (statusCode === 515) {
                    console.log("[SENNW] restart otomatis WhatsApp...");
                } else if (shouldReconnect) {
                    console.log(
                        `[SENNW] koneksi terputus (code: ${statusCode ?? "unknown"}), menghubungkan ulang...`
                    );
                } else {
                    console.log(
                        `[SENNW] session logged out, hapus '${path.basename(config.sessionDir)}' lalu pairing ulang.`
                    );
                }

                if (shouldReconnect) {
                    setTimeout(startBot, 3000);
                }
            }
        });

        sock.ev.on("messages.upsert", async chatUpdate => {
            const type = chatUpdate?.type;
            if (type !== "notify" && type !== "append") return;

            for (const msg of chatUpdate?.messages || []) {
                if (!msg?.message) continue;
                await handleMessage(sock, msg);
            }
        });
    } catch (err) {
        console.error("[SENNW] error startBot:", err?.message || err);
    }
}

await loadPlugins();
await startBot();
