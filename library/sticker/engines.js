let sharpInstance = null;
let jimpModule = null;
const fontCache = new Map();

export async function getSharp() {
    if (sharpInstance) return sharpInstance;
    try {
        const mod = await import("sharp");
        sharpInstance = mod.default || mod;
        return sharpInstance;
    } catch (err) {
        throw new Error(
            `Modul 'sharp' gagal dimuat. Pastikan '@img/sharp-wasm32' sudah terpasang dengan 'npm install sharp @img/sharp-wasm32'. Detail: ${err?.message || err}`
        );
    }
}

export async function getJimp() {
    if (jimpModule) return jimpModule;
    const jimpPkg = await import("jimp");
    const Jimp = jimpPkg.Jimp || jimpPkg.default?.Jimp || jimpPkg.default;

    let loadFont = jimpPkg.loadFont;
    let HorizontalAlign = jimpPkg.HorizontalAlign;
    let VerticalAlign = jimpPkg.VerticalAlign;
    let fonts = {};

    try {
        const fontMod = await import("jimp/fonts");
        fonts = fontMod;
        loadFont = loadFont || fontMod.loadFont;
    } catch {}

    try {
        const printMod = await import("@jimp/plugin-print");
        HorizontalAlign = HorizontalAlign || printMod.HorizontalAlign;
        VerticalAlign = VerticalAlign || printMod.VerticalAlign;
    } catch {}

    jimpModule = {
        Jimp,
        loadFont,
        HorizontalAlign: HorizontalAlign || { LEFT: 1, CENTER: 2, RIGHT: 4 },
        VerticalAlign: VerticalAlign || { TOP: 1, MIDDLE: 2, BOTTOM: 8 },
        fonts
    };
    return jimpModule;
}

export async function getCachedFont(fontSrc) {
    if (!fontSrc) return null;
    if (fontCache.has(fontSrc)) return fontCache.get(fontSrc);

    const { loadFont } = await getJimp();
    if (typeof loadFont !== "function") return null;

    const loaded = await loadFont(fontSrc);
    fontCache.set(fontSrc, loaded);
    return loaded;
}
