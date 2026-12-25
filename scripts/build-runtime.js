#!/usr/bin/env node
"use strict";

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
process.env.NEXT_TELEMETRY_DISABLED = "1";

if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
  console.log("[doctor-image] Skipping runtime build on Vercel (platform runs its own build).");
  process.exit(0);
}

function run(command, args, opts = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    cwd: root,
    shell: false,
    ...opts,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

console.log("\n[doctor-image] Building the app...");

const nextBin = require.resolve("next/dist/bin/next", { paths: [root] });
run(process.execPath, [nextBin, "build"]);

const standalone = path.join(root, ".next", "standalone");

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("[doctor-image] Build finished but standalone output is missing.");
  process.exit(1);
}

console.log("[doctor-image] Assembling standalone runtime...");
copyDir(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
copyDir(path.join(root, "public"), path.join(standalone, "public"));

console.log("[doctor-image] Runtime ready. Run `doctor-image` to start the server.\n");
