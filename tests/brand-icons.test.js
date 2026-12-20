import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import manifest from "../app/manifest.js";

const assets = {
  "favicon.png": [64, 6],
  "favicon-light.png": [64, 6],
  "favicon-dark.png": [64, 6],
  "apple-touch-icon.png": [180, 6],
  "icon-192.png": [192, 6],
  "icon-512.png": [512, 6],
  "icon-maskable-512.png": [512, 6],
};
const read = path => readFileSync(new URL("../" + path, import.meta.url));

test("Melior icons have valid PNG signatures, dimensions and transparency", () => {
  for (const [name, [size, colorType]] of Object.entries(assets)) {
    const png = read("public/" + name);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", name);
    assert.equal(png.readUInt32BE(16), size, name);
    assert.equal(png.readUInt32BE(20), size, name);
    assert.equal(png[25], colorType, name);
  }
  assert.notDeepEqual(read("public/favicon-light.png"), read("public/favicon-dark.png"));
});

test("PWA offers native-sized icons and a dedicated Android maskable icon", () => {
  const m = manifest();
  assert.equal(m.short_name, "Melior");
  assert.equal(m.start_url, "/");
  assert.equal(m.display, "standalone");
  assert.deepEqual(m.icons, [
    {src:"/icon-192.png?v=9",sizes:"192x192",type:"image/png",purpose:"any"},
    {src:"/icon-512.png?v=9",sizes:"512x512",type:"image/png",purpose:"any"},
    {src:"/icon-maskable-512.png?v=9",sizes:"512x512",type:"image/png",purpose:"maskable"},
  ]);
});

test("browser metadata includes fallback, system theme icons and iOS touch icon", () => {
  const layout = read("app/layout.jsx").toString();
  assert.ok(layout.includes('url:"/favicon.png"'));
  assert.ok(layout.includes('url:"/favicon-light.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: light)"'));
  assert.ok(layout.includes('url:"/favicon-dark.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: dark)"'));
  assert.ok(layout.includes('apple:[{url:"/apple-touch-icon.png?v=9",type:"image/png",sizes:"180x180"}]'));
});

test("service worker caches new assets and uses Melior notification icons", () => {
  const worker = read("public/sw.js").toString();
  const install = worker.split('self.addEventListener("activate"')[0];
  for (const name of Object.keys(assets)) {
    assert.ok(install.includes("/" + name), name);
  }
  assert.ok(worker.includes('u.pathname==="/apple-touch-icon.png"'));
  assert.ok(worker.includes('icon:"/icon-192.png?v=9",badge:"/favicon-dark.png"'));
});
