function formatUptime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h}j ${m}m ${s}d`;
}

export default {
    command: ["ping", "p"],
    run: async ({ config, reply }) => {
        const startTime = Date.now();
        const uptime = formatUptime(process.uptime());
        const speedMs = Math.max(0, Date.now() - startTime);

        const text = [
            `╭─ *${(config.botName || "SENNW BOTZ").toUpperCase()} STATUS*`,
            `│ • *Status* : Online`,
            `│ • *Uptime* : ${uptime}`,
            `│ • *Speed* : ${speedMs} ms`,
            `╰──────────────`
        ].join("\n");

        await reply(text);
    }
};
