import fs from 'fs';
import path from 'path';
import sharp from '../server/node_modules/sharp/lib/index.js';

const UPLOAD_DIR = 'C:/Users/ammar/.gemini/antigravity/brain/dd470994-c06f-463c-9288-ac7f40439cfa/.user_uploaded';
const BRAIN_DIR = 'C:/Users/ammar/.gemini/antigravity/brain/dd470994-c06f-463c-9288-ac7f40439cfa';
const OUT_ASSETS = 'C:/Users/ammar/.gemini/antigravity/scratch/fit-station/client/public/assets';
const OUT_MEALS = path.join(OUT_ASSETS, 'meals');
const OUT_BURGER = path.join(OUT_ASSETS, 'burger');

fs.mkdirSync(OUT_MEALS, { recursive: true });
fs.mkdirSync(OUT_BURGER, { recursive: true });

// 1. Copy official Fit Station logo
fs.copyFileSync(
  path.join(UPLOAD_DIR, 'media_1796279239578_3b8972f8.jpg'),
  path.join(OUT_ASSETS, 'logo.jpg')
);

// Helper to crop normalized bounding box [x, y, w, h] (0..1) from an image
async function cropNormalized(srcPath, destPath, [nx, ny, nw, nh]) {
  const meta = await sharp(srcPath).metadata();
  const left = Math.max(0, Math.round(nx * meta.width));
  const top = Math.max(0, Math.round(ny * meta.height));
  const width = Math.min(meta.width - left, Math.round(nw * meta.width));
  const height = Math.min(meta.height - top, Math.round(nh * meta.height));

  await sharp(srcPath)
    .extract({ left, top, width, height })
    .resize(640, 480, { fit: 'cover' })
    .jpeg({ quality: 88 })
    .toFile(destPath);
}

// 2. Crop 9 Beef Meals from Meat Meals poster (media_1796279239578_5cba14d6.jpg)
const beefPoster = path.join(UPLOAD_DIR, 'media_1796279239578_5cba14d6.jpg');
const beefCols = [0.025, 0.355, 0.685]; // Left, Center, Right
const beefRows = [0.184, 0.384, 0.580]; // Row 1, Row 2, Row 3
const beefGrid = [
  // Row 1: Left=Shawarma, Center=Steak, Right=Piccata
  ['beef-shawarma', 0, 0],
  ['beef-steak', 1, 0],
  ['beef-piccata', 2, 0],
  // Row 2: Left=Teriyaki, Center=Burger, Right=Minced
  ['teriyaki-beef', 0, 1],
  ['beef-burger', 1, 1],
  ['minced-beef', 2, 1],
  // Row 3: Left=Dawood Brown, Center=Dawood Red, Right=Grilled Kofta
  ['dawood-kofta-brown', 0, 2],
  ['dawood-kofta-red', 1, 2],
  ['grilled-kofta', 2, 2],
];

for (const [slug, col, row] of beefGrid) {
  await cropNormalized(beefPoster, path.join(OUT_MEALS, `${slug}.jpg`), [
    beefCols[col],
    beefRows[row],
    0.295,
    0.105,
  ]);
}

// 3. Crop 10 Chicken Meals from Chicken Meals poster (media_1796279239578_771a7ac0.jpg)
const chickenPoster = path.join(UPLOAD_DIR, 'media_1796279239578_771a7ac0.jpg');
const chickenCols = [0.025, 0.355, 0.685];
const chickenRows = [0.180, 0.376, 0.573, 0.770];
const chickenGrid = [
  ['chicken-fajita', 0, 0],
  ['chicken-shawarma', 1, 0],
  ['grilled-chicken-breast', 2, 0],
  ['chicken-piccata', 0, 1],
  ['chicken-stroganoff', 1, 1],
  ['chicken-shish-tawook', 2, 1],
  ['chicken-curry', 0, 2],
  ['lemon-sauce-chicken', 1, 2],
  ['sweet-sour-chicken', 2, 2],
  ['teriyaki-chicken', 0, 3],
];

for (const [slug, col, row] of chickenGrid) {
  await cropNormalized(chickenPoster, path.join(OUT_MEALS, `${slug}.jpg`), [
    chickenCols[col],
    chickenRows[row],
    0.295,
    0.105,
  ]);
}

// 4. Crop 5 Pasta + 5 Salads from Pasta & Salads menu (media_1796279239578_19bc3319.jpg)
const pastaSaladPoster = path.join(UPLOAD_DIR, 'media_1796279239578_19bc3319.jpg');
const pastaRows = [0.265, 0.398, 0.531, 0.665, 0.798];
const pastaSlugs = [
  'minced-beef-pasta',
  'pasta-alfredo',
  'mushroom-pasta',
  'pink-sauce-pasta',
  'pesto-pasta',
];
for (let i = 0; i < pastaSlugs.length; i++) {
  await cropNormalized(pastaSaladPoster, path.join(OUT_MEALS, `${pastaSlugs[i]}.jpg`), [
    0.032,
    pastaRows[i],
    0.165,
    0.118,
  ]);
}

const saladRows = [0.265, 0.398, 0.535, 0.672, 0.808];
const saladSlugs = [
  'tuna-salad',
  'caesar-salad',
  'mexican-salad',
  'greek-salad',
  'chicken-apple-pomegranate-salad',
];
for (let i = 0; i < saladSlugs.length; i++) {
  await cropNormalized(pastaSaladPoster, path.join(OUT_MEALS, `${saladSlugs[i]}.jpg`), [
    0.512,
    saladRows[i],
    0.215,
    0.118,
  ]);
}

// 5. Copy assembled hero burger fallback
fs.copyFileSync(
  path.join(BRAIN_DIR, 'hero_burger_assembled_1796279345860.jpg'),
  path.join(OUT_BURGER, 'hero-assembled.jpg')
);

// 6. Convert isolated white-background burger layers into clean transparent PNGs
async function whiteBgToTransparentPng(srcPath, destPath) {
  const { data, info } = await sharp(srcPath)
    .resize(900, 900, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  // Flood-fill from all 4 edges for near-white background pixels so interior highlights stay opaque
  const visited = new Uint8Array(width * height);
  const queue = [];

  const isBg = (idx) => {
    const o = idx * channels;
    const r = out[o];
    const g = out[o + 1];
    const b = out[o + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return r > 228 && g > 228 && b > 228 && max - min < 26;
  };

  const enqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    if (isBg(idx)) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    out[idx * channels + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Soften 1px fringe on border pixels
  for (let i = 0; i < width * height; i++) {
    if (visited[i]) continue;
    const o = i * channels;
    const r = out[o];
    const g = out[o + 1];
    const b = out[o + 2];
    if (r > 236 && g > 236 && b > 236) {
      out[o + 3] = 90;
    }
  }

  await sharp(out, { raw: { width, height, channels } })
    .trim({ threshold: 10 })
    .png({ compressionLevel: 9 })
    .toFile(destPath);
}

const burgerLayers = [
  ['burger_layer_top_bun_1796279415409.jpg', 'top-bun.png'],
  ['burger_layer_patty_1796279365139.jpg', 'patty.png'],
  ['burger_layer_veggies_1796279379039.jpg', 'veggies.png'],
  ['burger_layer_bottom_bun_1796279392941.jpg', 'bottom-bun.png'],
];

for (const [srcFile, destFile] of burgerLayers) {
  await whiteBgToTransparentPng(path.join(BRAIN_DIR, srcFile), path.join(OUT_BURGER, destFile));
}

console.log('Prepared official logo, 29 real Fit Station meal photos, hero fallback, and 4 transparent 3D burger PNG layers!');
