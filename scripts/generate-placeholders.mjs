/**
 * Original placeholder drawings for Outdoor Haus.
 * These are site graphics, not photographs and not records of completed work.
 * Replace the PNGs in public/placeholders when approved assets arrive.
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SAND = [239, 231, 219, 255];
const SAND_DEEP = [214, 201, 182, 255];
const SAGE = [111, 123, 99, 255];
const CHAR = [58, 58, 58, 255];

const GLYPHS = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "01010", "01010"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
};

function crc32(buffer) {
  let crc = ~0;
  for (let index = 0; index < buffer.length; index += 1) {
    crc ^= buffer[index];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function createCanvas(width, height) {
  const buffer = Buffer.alloc(width * height * 4, 255);

  function fillRect(x, y, w, h, color) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(width, Math.ceil(x + w));
    const y1 = Math.min(height, Math.ceil(y + h));
    for (let row = y0; row < y1; row += 1) {
      let offset = (row * width + x0) * 4;
      for (let column = x0; column < x1; column += 1) {
        buffer[offset] = color[0];
        buffer[offset + 1] = color[1];
        buffer[offset + 2] = color[2];
        buffer[offset + 3] = color[3];
        offset += 4;
      }
    }
  }

  function strokeRect(x, y, w, h, color, weight) {
    fillRect(x, y, w, weight, color);
    fillRect(x, y + h - weight, w, weight, color);
    fillRect(x, y, weight, h, color);
    fillRect(x + w - weight, y, weight, h, color);
  }

  function hatch(x, y, w, h, color, gap) {
    for (let row = Math.floor(y); row < y + h; row += gap) {
      fillRect(x, row, w, 2, color);
    }
  }

  function text(x, y, message, scale, color) {
    let cursor = x;
    for (const character of message) {
      const glyph = GLYPHS[character] ?? GLYPHS[" "];
      for (let row = 0; row < glyph.length; row += 1) {
        for (let column = 0; column < glyph[row].length; column += 1) {
          if (glyph[row][column] === "1") {
            fillRect(cursor + column * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cursor += 6 * scale;
    }
  }

  function titleBlock(x, y) {
    fillRect(x, y, 520, 92, SAND);
    strokeRect(x, y, 520, 92, CHAR, 2);
    text(x + 20, y + 16, "PLACEHOLDER", 4, CHAR);
    text(x + 20, y + 52, "AWAITING APPROVED ASSET", 2, CHAR);
  }

  function plate() {
    fillRect(0, 0, width, height, SAND);
    strokeRect(28, 28, width - 56, height - 56, CHAR, 2);
  }

  function toPng() {
    const raw = Buffer.alloc((width * 4 + 1) * height);
    for (let row = 0; row < height; row += 1) {
      const start = row * (width * 4 + 1);
      raw[start] = 0;
      buffer.copy(raw, start + 1, row * width * 4, (row + 1) * width * 4);
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header[8] = 8;
    header[9] = 6;
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    return Buffer.concat([
      signature,
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }

  return { fillRect, strokeRect, hatch, text, titleBlock, plate, toPng, width, height };
}

function drawHero(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.hatch(w * 0.58, h * 0.16, w * 0.32, h * 0.5, SAGE, 14);
  canvas.strokeRect(w * 0.58, h * 0.16, w * 0.32, h * 0.5, SAGE, 3);
  canvas.fillRect(0, h * 0.7, w, h * 0.3, SAND_DEEP);
  canvas.strokeRect(28, 28, w - 56, h - 56, CHAR, 2);

  const houseX = w * 0.12;
  const houseY = h * 0.2;
  const houseW = w * 0.3;
  const houseH = h * 0.46;
  canvas.fillRect(houseX, houseY, houseW, houseH, SAND);
  canvas.strokeRect(houseX, houseY, houseW, houseH, CHAR, 4);
  canvas.fillRect(houseX - 18, houseY - 8, houseW + 70, 10, CHAR);
  canvas.strokeRect(houseX + houseW * 0.12, houseY + houseH * 0.16, houseW * 0.28, houseH * 0.28, CHAR, 3);
  canvas.fillRect(houseX + houseW * 0.25, houseY + houseH * 0.16, 3, houseH * 0.28, CHAR);
  canvas.strokeRect(houseX + houseW * 0.58, houseY + houseH * 0.38, houseW * 0.2, houseH * 0.62, CHAR, 3);

  for (let index = 0; index < 6; index += 1) {
    canvas.fillRect(w * 0.44 + index * w * 0.055, h * 0.34, 8, h * 0.36, CHAR);
  }
  canvas.fillRect(w * 0.42, h * 0.33, w * 0.34, 8, CHAR);
  for (let index = 0; index < 16; index += 1) {
    canvas.fillRect(w * 0.43 + index * (w * 0.02), h * 0.26, 4, h * 0.08, CHAR);
  }

  canvas.fillRect(w * 0.14, h * 0.78, w * 0.22, h * 0.08, SAGE);
  canvas.titleBlock(w * 0.08, h * 0.08);
}

function drawKitchen(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.fillRect(w * 0.12, h * 0.62, w * 0.76, h * 0.16, SAND_DEEP);
  canvas.strokeRect(w * 0.12, h * 0.62, w * 0.76, h * 0.16, CHAR, 4);
  canvas.fillRect(w * 0.12, h * 0.58, w * 0.76, 8, CHAR);
  canvas.strokeRect(w * 0.18, h * 0.28, w * 0.22, h * 0.22, CHAR, 3);
  canvas.strokeRect(w * 0.46, h * 0.28, w * 0.28, h * 0.22, CHAR, 3);
  canvas.fillRect(w * 0.5, h * 0.36, w * 0.2, 4, SAGE);
  canvas.fillRect(w * 0.2, h * 0.66, w * 0.14, h * 0.08, SAGE);
  canvas.strokeRect(w * 0.2, h * 0.66, w * 0.14, h * 0.08, CHAR, 2);
  canvas.fillRect(w * 0.12, h * 0.22, w * 0.76, 4, CHAR);
  for (let index = 0; index < 8; index += 1) {
    canvas.fillRect(w * 0.16 + index * w * 0.09, h * 0.18, 4, h * 0.08, CHAR);
  }
  canvas.titleBlock(w * 0.12, h * 0.08);
}

function drawPergola(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.hatch(w * 0.14, h * 0.22, w * 0.72, h * 0.18, SAGE, 16);
  for (let index = 0; index < 7; index += 1) {
    canvas.fillRect(w * 0.16 + index * w * 0.11, h * 0.36, 10, h * 0.4, CHAR);
  }
  canvas.fillRect(w * 0.14, h * 0.36, w * 0.72, 10, CHAR);
  canvas.fillRect(w * 0.14, h * 0.76, w * 0.72, 8, SAND_DEEP);
  canvas.strokeRect(w * 0.14, h * 0.76, w * 0.72, h * 0.06, CHAR, 3);
  canvas.titleBlock(w * 0.12, h * 0.08);
}

function drawLandscape(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.fillRect(w * 0.12, h * 0.28, w * 0.76, h * 0.14, SAND_DEEP);
  canvas.strokeRect(w * 0.12, h * 0.28, w * 0.76, h * 0.14, CHAR, 3);
  canvas.fillRect(w * 0.18, h * 0.46, w * 0.64, h * 0.14, SAND_DEEP);
  canvas.strokeRect(w * 0.18, h * 0.46, w * 0.64, h * 0.14, CHAR, 3);
  canvas.hatch(w * 0.24, h * 0.64, w * 0.52, h * 0.14, SAGE, 12);
  canvas.strokeRect(w * 0.24, h * 0.64, w * 0.52, h * 0.14, CHAR, 3);
  canvas.fillRect(w * 0.46, h * 0.28, w * 0.08, h * 0.5, SAND);
  canvas.strokeRect(w * 0.46, h * 0.28, w * 0.08, h * 0.5, CHAR, 3);
  canvas.titleBlock(w * 0.12, h * 0.08);
}

function drawFeatures(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.strokeRect(w * 0.18, h * 0.28, w * 0.64, h * 0.5, CHAR, 4);
  canvas.hatch(w * 0.28, h * 0.38, w * 0.44, h * 0.3, SAGE, 14);
  canvas.strokeRect(w * 0.28, h * 0.38, w * 0.44, h * 0.3, CHAR, 3);
  canvas.fillRect(w * 0.42, h * 0.48, w * 0.16, h * 0.12, SAND);
  canvas.strokeRect(w * 0.42, h * 0.48, w * 0.16, h * 0.12, CHAR, 3);
  canvas.fillRect(w * 0.18, h * 0.28, 18, h * 0.16, CHAR);
  canvas.fillRect(w * 0.78, h * 0.62, 18, h * 0.16, CHAR);
  canvas.titleBlock(w * 0.12, h * 0.08);
}

function drawCourtyard(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.strokeRect(w * 0.16, h * 0.22, w * 0.68, h * 0.58, CHAR, 4);
  canvas.strokeRect(w * 0.28, h * 0.34, w * 0.44, h * 0.34, CHAR, 3);
  canvas.hatch(w * 0.32, h * 0.38, w * 0.16, h * 0.12, SAGE, 10);
  canvas.hatch(w * 0.52, h * 0.52, w * 0.16, h * 0.12, SAGE, 10);
  canvas.fillRect(w * 0.44, h * 0.46, w * 0.12, h * 0.1, SAND_DEEP);
  canvas.strokeRect(w * 0.44, h * 0.46, w * 0.12, h * 0.1, CHAR, 3);
  canvas.fillRect(w * 0.46, h * 0.22, w * 0.08, h * 0.12, SAND);
  canvas.strokeRect(w * 0.46, h * 0.22, w * 0.08, h * 0.12, CHAR, 3);
  canvas.titleBlock(w * 0.14, h * 0.08);
}

function drawTerrace(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.fillRect(w * 0.12, h * 0.58, w * 0.76, h * 0.16, SAND_DEEP);
  canvas.strokeRect(w * 0.12, h * 0.58, w * 0.76, h * 0.16, CHAR, 4);
  canvas.strokeRect(w * 0.16, h * 0.28, w * 0.42, h * 0.26, CHAR, 3);
  for (let index = 0; index < 5; index += 1) {
    canvas.fillRect(w * 0.62 + index * w * 0.05, h * 0.32, 6, h * 0.26, CHAR);
  }
  canvas.fillRect(w * 0.6, h * 0.3, w * 0.26, 8, CHAR);
  canvas.hatch(w * 0.16, h * 0.78, w * 0.3, h * 0.08, SAGE, 10);
  canvas.titleBlock(w * 0.12, h * 0.08);
}

function drawGardenRoom(canvas) {
  const { width: w, height: h } = canvas;
  canvas.plate();
  canvas.strokeRect(w * 0.22, h * 0.2, w * 0.56, h * 0.58, CHAR, 4);
  canvas.fillRect(w * 0.22, h * 0.2, w * 0.56, 12, CHAR);
  canvas.strokeRect(w * 0.34, h * 0.36, w * 0.32, h * 0.28, CHAR, 3);
  canvas.fillRect(w * 0.49, h * 0.36, 3, h * 0.28, CHAR);
  canvas.fillRect(w * 0.34, h * 0.49, w * 0.32, 3, CHAR);
  canvas.hatch(w * 0.18, h * 0.8, w * 0.64, h * 0.06, SAGE, 8);
  canvas.titleBlock(w * 0.12, h * 0.84);
}

const drawings = [
  ["hero.png", 1800, 1200, drawHero],
  ["service-kitchens.png", 1000, 1250, drawKitchen],
  ["service-pergolas.png", 1000, 1250, drawPergola],
  ["service-landscape.png", 1000, 1250, drawLandscape],
  ["service-features.png", 1000, 1250, drawFeatures],
  ["study-01.png", 1200, 1500, drawCourtyard],
  ["study-02.png", 1200, 1500, drawTerrace],
  ["study-03.png", 1200, 1500, drawGardenRoom],
];

const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "placeholders");
mkdirSync(directory, { recursive: true });

for (const [filename, width, height, draw] of drawings) {
  const canvas = createCanvas(width, height);
  draw(canvas);
  writeFileSync(path.join(directory, filename), canvas.toPng());
  console.log(`wrote ${filename}`);
}
