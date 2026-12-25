import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import JSZip from "jszip";

const port = Number(process.env.DOCTOR_IMAGE_TEST_PORT ?? 3000);
assert(Number.isInteger(port) && port >= 1 && port <= 65535, "Use a valid loopback port");
const base = `http://127.0.0.1:${port}`;
const fixture = await sharp({ create: { width: 32, height: 24, channels: 3, background: "#7345cc" } }).png().toBuffer();
const send = async (route, options = {}, names = ["sample.png"]) => {
  const form = new FormData();
  for (const name of names) form.append(names.length === 1 ? "file" : "files", new Blob([fixture], { type: "image/png" }), name);
  for (const [key, value] of Object.entries(options)) form.append(key, String(value));
  return fetch(base + "/api/" + route, { method: "POST", body: form, signal: AbortSignal.timeout(20000) });
};
async function successful(response) {
  if (!response.ok) assert.fail(`HTTP ${response.status}: ${await response.text()}`);
  return Buffer.from(await response.arrayBuffer());
}

test("local Doctor Image UI and icon assets", async () => {
  const home = await fetch(base).then(r => r.text());
  assert(home.includes("Doctor Image home"));
  assert(home.includes("Email Doctor Image support"));
  for (const route of ["convert", "compress", "resize", "crop", "rotate", "metadata", "watermark", "batch", "sequence"]) {
    const response = await fetch(base + "/tools/" + route);
    assert.equal(response.status, 200, route);
    assert((await response.text()).includes("Back to tools"));
  }
  for (const path of ["/icon.png", "/favicon.ico"]) assert.equal((await fetch(base + path)).status, 200);
});

for (const format of ["png", "jpeg", "webp", "avif", "tiff", "gif", "heif", "svg", "bmp", "ico"]) {
  test(`convert to ${format}: encoded file agrees with MIME`, async () => {
    const response = await send("convert", { format, quality: 80 });
    const body = await successful(response);
    const actual = response.headers.get("X-Image-Format");
    assert(format === "heif" ? ["heif", "avif"].includes(actual) : actual === format);
    if (format === "bmp") assert.equal(body.toString("ascii", 0, 2), "BM");
    else if (format === "ico") assert.equal(body.readUInt32LE(0), 65536);
    else if (format === "svg") assert(body.toString().startsWith("<svg"));
    else assert((await sharp(body).metadata()).width > 0);
  });
}
for (const [route, options] of [
  ["compress", { quality: 70 }],
  ["resize", { width: 16, height: 12, fit: "inside" }],
  ["crop", { preset: "square" }],
  ["rotate", { angle: 90 }],
  ["watermark", { text: "Test", fontSize: 8, position: "center", opacity: 0.5 }],
  ["strip-metadata", { mode: "all" }],
]) {
  test(`${route} processes a synthetic image`, async () => {
    const response = await send(route, options);
    const metadata = await sharp(await successful(response)).metadata();
    assert(metadata.width > 0 && metadata.height > 0);
    if (route === "resize") assert.equal(metadata.width, 16);
    if (route === "crop") assert.equal(metadata.width, metadata.height);
    if (route === "rotate") assert.equal(metadata.width, 24);
  });
}
test("metadata reports original dimensions", async () => {
  const response = await send("metadata");
  assert.equal(response.status, 200);
  const json = await response.json();
  assert.equal(json.data.width, 32);
  assert.equal(json.data.height, 24);
});
test("batch returns unique, correctly named ZIP entries", async () => {
  const response = await send("batch", { doConvert: true, format: "webp", quality: 80 }, ["sample.png", "sample.png", "sample (1).png"]);
  const zip = await JSZip.loadAsync(await successful(response));
  const names = Object.keys(zip.files);
  assert.equal(names.length, 3);
  for (const name of names) {
    assert(name.endsWith(".webp"));
    assert.equal((await sharp(await zip.files[name].async("nodebuffer")).metadata()).format, "webp");
  }
});
test("sequence accepts a final one-frame chunk and encodes JPG correctly", async () => {
  const response = await send("sequence", { operation: "jpeg", startIndex: 1, totalFiles: 2 });
  const zip = await JSZip.loadAsync(await successful(response));
  assert.deepEqual(Object.keys(zip.files), ["frame_0002.jpg"]);
  assert.equal((await sharp(await zip.files["frame_0002.jpg"].async("nodebuffer")).metadata()).format, "jpeg");
});
test("expected invalid options are client errors, not internal failures", async () => {
  for (const [route,options] of [["convert",{format:"not-a-format"}],["resize",{}],["crop",{}],["rotate",{angle:12}],["sequence",{}]]) {
    const response = await send(route,options);
    assert.equal(response.status,400,route);
  }
});
