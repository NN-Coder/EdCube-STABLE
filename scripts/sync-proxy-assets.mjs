import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function copyFile(srcRel, destRel) {
  const src = path.join(root, srcRel);
  const dest = path.join(root, destRel);
  if (!fs.existsSync(src)) {
    console.warn(`[sync-proxy-assets] Missing source: ${srcRel}`);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

const copies = [
  // Scramjet core + WASM
  [
    "node_modules/@mercuryworkshop/scramjet/dist/scramjet.js",
    "public/scramjet/scramjet.js",
  ],
  [
    "node_modules/@mercuryworkshop/scramjet/dist/scramjet.wasm",
    "public/scramjet/scramjet.wasm",
  ],
  // Scramjet controller
  [
    "node_modules/@mercuryworkshop/scramjet-controller/dist/controller.api.js",
    "public/controller/controller.api.js",
  ],
  [
    "node_modules/@mercuryworkshop/scramjet-controller/dist/controller.inject.js",
    "public/controller/controller.inject.js",
  ],
  [
    "node_modules/@mercuryworkshop/scramjet-controller/dist/controller.sw.js",
    "public/controller/controller.sw.js",
  ],
  // Ultraviolet
  [
    "node_modules/@titaniumnetwork-dev/ultraviolet/dist/uv.bundle.js",
    "public/uv/uv.bundle.js",
  ],
  [
    "node_modules/@titaniumnetwork-dev/ultraviolet/dist/uv.client.js",
    "public/uv/uv.client.js",
  ],
  [
    "node_modules/@titaniumnetwork-dev/ultraviolet/dist/uv.handler.js",
    "public/uv/uv.handler.js",
  ],
  [
    "node_modules/@titaniumnetwork-dev/ultraviolet/dist/uv.sw.js",
    "public/uv/uv.sw.js",
  ],
  // Bare-Mux
  [
    "node_modules/@mercuryworkshop/bare-mux/dist/worker.js",
    "public/baremux/worker.js",
  ],
  [
    "node_modules/@mercuryworkshop/bare-mux/dist/index.mjs",
    "public/baremux/index.mjs",
  ],
  // Libcurl Transport
  [
    "node_modules/@mercuryworkshop/libcurl-transport/dist/index.mjs",
    "public/libcurl/index.mjs",
  ],
];

for (const [src, dest] of copies) {
  copyFile(src, dest);
}

console.log(`[sync-proxy-assets] Synced ${copies.length} proxy asset files.`);
