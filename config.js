import path from "path";

export const config = {
    botName: "Sennw Botz",
    botVersion: "1.0.0",
    ownerName: "HamzSenpaii",
    ownerNumber: "6285169684517",
    mode: "public", // "public" atau "self"
    prefix: ".",

    // Pengaturan Pairing Code
    usePairingCode: true, // true = pakai pairing code, false = pakai QR di terminal
    pairingNumber: "6285169684517",

    // Path folder & aset
    sessionDir: path.join(process.cwd(), "sennw_session"),
    pluginsDir: path.join(process.cwd(), "plugins"),
    libraryDir: path.join(process.cwd(), "library"),
    bannerPath: path.join(process.cwd(), "library", "images", "sennw.jpg"),

    // Log level pino ("silent", "error", "warn", "info")
    logLevel: "silent"
};
