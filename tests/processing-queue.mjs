import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Transpile only the standalone queue module; compatible with Node 20+.
const source = await readFile(new URL("../src/server/processing-queue.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const { ProcessingQueue } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));

test("FIFO, exact active limit, bounded waiting queue and idempotent release", async () => {
  const queue = new ProcessingQueue(2, 2, 1000);
  const one = await queue.acquire();
  const two = await queue.acquire();
  const order = [];
  const pendingOne = queue.acquire().then(release => { order.push(1); return release; });
  const pendingTwo = queue.acquire().then(release => { order.push(2); return release; });
  assert.deepEqual(queue.snapshot(), { active: 2, pending: 2, concurrency: 2, maxPending: 2 });
  await assert.rejects(queue.acquire(), { code: "QUEUE_FULL" });
  one();
  one(); // double release must not admit a second request
  const third = await pendingOne;
  assert.deepEqual(order, [1]);
  two();
  const fourth = await pendingTwo;
  assert.deepEqual(order, [1, 2]);
  third();
  fourth();
  assert.equal(queue.snapshot().active, 0);
  assert.equal(queue.snapshot().pending, 0);
});

test("waiting job timeout frees its place; active slot remains occupied", async () => {
  const queue = new ProcessingQueue(1, 1, 30);
  const active = await queue.acquire();
  await assert.rejects(queue.acquire(), { code: "QUEUE_TIMEOUT" });
  assert.equal(queue.snapshot().active, 1);
  assert.equal(queue.snapshot().pending, 0);
  active();
  const again = await queue.acquire();
  again();
  assert.equal(queue.snapshot().active, 0);
});

test("waiting client abort removes only its own request", async () => {
  const queue = new ProcessingQueue(1, 2, 1000);
  const active = await queue.acquire();
  const controller = new AbortController();
  const aborted = queue.acquire(controller.signal);
  const next = queue.acquire();
  controller.abort();
  await assert.rejects(aborted, { code: "QUEUE_ABORTED" });
  assert.equal(queue.snapshot().pending, 1);
  active();
  const release = await next;
  release();
  assert.equal(queue.snapshot().active, 0);
});

test("already cancelled requests never acquire a slot", async () => {
  const queue = new ProcessingQueue(1, 1, 1000);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(queue.acquire(controller.signal), { code: "QUEUE_ABORTED" });
  assert.equal(queue.snapshot().active, 0);
});
