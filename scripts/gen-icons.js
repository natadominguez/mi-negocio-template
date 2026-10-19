// Genera icon-192.png e icon-512.png sin dependencias externas.
// Uso: node scripts/gen-icons.js
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");

const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
}

function encodePNG(size, pixelFn) {
    const SS = 4; // supersampling para bordes suaves
    const raw = Buffer.alloc(size * (size * 4 + 1));
    for (let y = 0; y < size; y++) {
        const row = y * (size * 4 + 1);
        raw[row] = 0;
        for (let x = 0; x < size; x++) {
            let r = 0,
                g = 0,
                b = 0,
                a = 0;
            for (let sy = 0; sy < SS; sy++) {
                for (let sx = 0; sx < SS; sx++) {
                    const p = pixelFn(
                        (x + (sx + 0.5) / SS) / size,
                        (y + (sy + 0.5) / SS) / size
                    );
                    r += p[0];
                    g += p[1];
                    b += p[2];
                    a += p[3];
                }
            }
            const n = SS * SS;
            const o = row + 1 + x * 4;
            raw[o] = r / n;
            raw[o + 1] = g / n;
            raw[o + 2] = b / n;
            raw[o + 3] = a / n;
        }
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr[8] = 8;
    ihdr[9] = 6; // RGBA
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", ihdr),
        chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}

// Colores Tailwind
const AMBER_700 = [180, 83, 9];
const AMBER_100 = [254, 243, 199];
const AMBER_600 = [217, 119, 6];

// Ícono: cuadrado redondeado ámbar + "bollo" (círculo claro con 3 marcas)
function pixel(u, v) {
    const corner = 0.22;
    const ax = Math.abs(u - 0.5);
    const ay = Math.abs(v - 0.5);
    let inside = ax <= 0.5 && ay <= 0.5;
    if (ax > 0.5 - corner && ay > 0.5 - corner) {
        const dx = ax - (0.5 - corner);
        const dy = ay - (0.5 - corner);
        inside = dx * dx + dy * dy <= corner * corner;
    }
    if (!inside) return [0, 0, 0, 0];

    const bx = u - 0.5;
    const by = v - 0.52;
    const br = 0.27;
    if (bx * bx + by * by <= br * br) {
        // marcas diagonales del bollo
        for (const k of [-0.13, 0, 0.13]) {
            if (Math.abs(by - 0.5 * bx - k) < 0.016) return [...AMBER_600, 255];
        }
        return [...AMBER_100, 255];
    }
    return [...AMBER_700, 255];
}

for (const size of [192, 512]) {
    const file = path.join(__dirname, "..", `icon-${size}.png`);
    fs.writeFileSync(file, encodePNG(size, pixel));
    console.log(`✔ ${file}`);
}
