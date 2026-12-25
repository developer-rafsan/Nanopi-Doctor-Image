#!/usr/bin/env node
"use strict";

const { spawn, spawnSync } = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const net = require("node:net");
const fs = require("node:fs");

const SERVER_REL = path.join(".next", "standalone", "server.js");
const SERVER_PATH = path.join(__dirname, "..", SERVER_REL);

function parseArgs(argv) {
  const args = {
    port: 3000,
    host: "127.0.0.1",
    open: true,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case "-h":
      case "--help":
        args.help = true;
        break;
      case "-v":
      case "--version":
        args.version = true;
        break;
      case "-p":
      case "--port":
        args.port = Number(argv[++i]);
        break;
      case "--host":
        args.host = argv[++i];
        break;
      case "--no-open":
        args.open = false;
        break;
      default:
        if (arg.startsWith("--port=")) {
          args.port = Number(arg.split("=")[1]);
        } else if (arg.startsWith("--host=")) {
          args.host = arg.split("=")[1];
        } else {
          throw new Error(`Unknown option: ${arg}. Use --help.`);
        }
    }
  }

  if (!Number.isInteger(args.port) || args.port < 1 || args.port > 65535) {
    throw new Error("Port must be an integer between 1 and 65535.");
  }
  if (!args.host || args.host.startsWith("-")) throw new Error("Provide a valid host.");
  return args;
}

function isPortFree(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

async function findFreePort(preferred, host) {
  if (await isPortFree(preferred, host)) return preferred;
  for (let port = preferred + 1; port <= Math.min(65535, preferred + 100); port++) {
    if (await isPortFree(port, host)) return port;
  }
  return 0;
}

function waitForHealth(url, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode === 200) {
          resolve();
        } else {
          retry();
        }
      });
      req.on("error", retry);
      req.setTimeout(2000, () => req.destroy(new Error("Health request timed out")));
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Server did not become ready within ${timeoutMs}ms`));
        return;
      }
      setTimeout(attempt, 500);
    };
    attempt();
  });
}

function openBrowser(url) {
  const platform = process.platform;
  let cmd;
  let args;

  if (platform === "darwin") {
    cmd = "open";
    args = [url];
  } else if (platform === "win32") {
    cmd = "cmd";
    args = ["/c", "start", "", url];
  } else {
    cmd = "xdg-open";
    args = [url];
  }

  const child = spawn(cmd, args, { stdio: "ignore", detached: true });
  child.on("error", () => {});
  child.unref();
}

function printHelp() {
  console.log(`
  doctor-image — self-hosted image converter

  Usage:
    doctor-image                Start the server and open the browser
    doctor-image --port 8080    Run on a specific port
    doctor-image --host 0.0.0.0 Expose on your local network
    doctor-image --no-open      Start without opening the browser
    doctor-image --version      Print the installed version
  `);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.version) {
    console.log(require("../package.json").version);
    return;
  }

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  if (!fs.existsSync(SERVER_PATH)) {
    console.log(
      "\n[doctor-image] First run detected — building the app locally " +
        "(can take a few minutes)...\n"
    );

    const buildScript = path.join(__dirname, "..", "scripts", "build-runtime.js");
    if (!fs.existsSync(buildScript)) {
      console.error("[!] App source is missing. Reinstall with `npm install -g doctor-image`.");
      process.exit(1);
    }

    const result = spawnSync(process.execPath, [buildScript], {
      stdio: "inherit",
      cwd: path.join(__dirname, ".."),
    });

    if (result.status !== 0 || !fs.existsSync(SERVER_PATH)) {
      console.error("\n[!] Build failed. Make sure your machine has network access.");
      process.exit(1);
    }

    console.log("\n[doctor-image] Build complete. Starting server...\n");
  }

  const port = await findFreePort(args.port, args.host);
  if (port === 0) {
    console.error("[!] Could not find a free port.");
    process.exit(1);
  }

  const browserHost = args.host === "0.0.0.0" ? "127.0.0.1" : args.host === "::" ? "::1" : args.host;
  const url = `http://${browserHost.includes(":") ? `[${browserHost}]` : browserHost}:${port}`;
  const tempDir = path.join(os.tmpdir(), "doctor-image");

  const env = {
    ...process.env,
    PORT: String(port),
    HOSTNAME: args.host,
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
    TEMP_DIR: tempDir,
  };

  console.log(`\n  ◧ doctor-image — image converter`);
  console.log(`  ─────────────────────────────────────────`);

  const child = spawn(process.execPath, [SERVER_PATH], {
    env,
    cwd: path.dirname(SERVER_PATH),
    stdio: "inherit",
  });
  child.on("error", () => { console.error("[doctor-image] Could not launch the local server."); process.exit(1); });
  child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 0)));

  const shutdown = () => {
    if (!child.killed) child.kill("SIGTERM");
    setTimeout(() => process.exit(0), 200);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await waitForHealth(`${url}/api/health`, 30000);
  } catch {
    if (child.exitCode === null) child.kill();
    console.error("\n[!] Server failed to start.");
    process.exit(1);
  }

  if (args.open) {
    openBrowser(url);
  }

  console.log(`  Local:   ${url}`);
  console.log(`  Health:  ${url}/api/health`);
  console.log(`  Temp:    ${tempDir}`);
  console.log(`\n  Press Ctrl+C to stop the server.\n`);

}

main().catch((err) => {
  console.error("[!] Unexpected error:", err.message);
  process.exit(1);
});
