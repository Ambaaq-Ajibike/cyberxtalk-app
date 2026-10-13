import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextCli = require.resolve("next/dist/bin/next");
const shutdownTimeoutMs = 10_000;
const maxWorkerRestartDelayMs = 30_000;

let webProcess;
let workerProcess;
let stopping = false;
let workerRestartTimer;
let workerRestartCount = 0;
let shutdownPromise;

function launchWeb() {
  webProcess = spawn(process.execPath, [nextCli, "start"], {
    env: process.env,
    stdio: "inherit",
  });

  webProcess.once("error", (error) => {
    console.error("[web] failed to start", error);
    void shutdown(1);
  });
  webProcess.once("close", (code, signal) => {
    if (stopping) return;
    console.error(
      `[web] exited${signal ? ` from ${signal}` : ` with code ${code ?? 1}`}.`,
    );
    void shutdown(code ?? 1);
  });
}

function launchWorker() {
  if (stopping) return;

  const startedAt = Date.now();
  const child = spawn(
    process.execPath,
    ["--conditions=react-server", "--import=tsx", "src/worker/index.ts"],
    { env: process.env, stdio: "inherit" },
  );
  workerProcess = child;

  child.once("error", (error) => {
    console.error("[worker] failed to start; it will be restarted", error);
  });
  child.once("close", (code, signal) => {
    if (workerProcess === child) workerProcess = undefined;
    if (stopping) return;

    console.error(
      `[worker] exited${signal ? ` from ${signal}` : ` with code ${code ?? 1}`}; scheduling restart.`,
    );

    if (Date.now() - startedAt >= 60_000) workerRestartCount = 0;
    const delay = Math.min(1_000 * 2 ** workerRestartCount, maxWorkerRestartDelayMs);
    workerRestartCount += 1;
    workerRestartTimer = setTimeout(launchWorker, delay);
    console.info(`[worker] restarting in ${Math.ceil(delay / 1_000)}s.`);
  });
}

function stopChild(child) {
  if (
    !child ||
    !child.pid ||
    child.exitCode !== null ||
    child.signalCode !== null
  ) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const forceKillTimer = setTimeout(() => child.kill("SIGKILL"), shutdownTimeoutMs);
    forceKillTimer.unref();
    child.once("close", () => {
      clearTimeout(forceKillTimer);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

function shutdown(exitCode = 0) {
  if (shutdownPromise) return shutdownPromise;
  stopping = true;
  if (workerRestartTimer) clearTimeout(workerRestartTimer);
  process.exitCode = exitCode;
  shutdownPromise = Promise.all([stopChild(workerProcess), stopChild(webProcess)]);
  return shutdownPromise;
}

process.once("SIGINT", () => void shutdown(0));
process.once("SIGTERM", () => void shutdown(0));

launchWeb();
launchWorker();
