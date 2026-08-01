import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextCli = require.resolve("next/dist/bin/next");

const processes: ChildProcess[] = [
  start("web", process.execPath, [nextCli, "dev"]),
  start("worker", process.execPath, [
    "--watch",
    "--conditions=react-server",
    "--import=tsx",
    "src/worker/index.ts",
  ]),
];

let shuttingDown = false;

function start(label: string, command: string, arguments_: string[]): ChildProcess {
  const child = spawn(command, arguments_, {
    env: process.env,
    stdio: "inherit",
  });

  child.on("error", (error) => {
    console.error(`[${label}] failed to start`, error);
    shutdown(1);
  });
  child.on("exit", (code, signal) => {
    if (!shuttingDown) {
      console.error(
        `[${label}] exited${signal ? ` from ${signal}` : ` with code ${code ?? 1}`}.`,
      );
      shutdown(code ?? 1);
    }
  });
  return child;
}

function shutdown(exitCode = 0): void {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of processes) {
    if (!child.killed) child.kill("SIGTERM");
  }
  process.exitCode = exitCode;
}

process.once("SIGINT", () => shutdown());
process.once("SIGTERM", () => shutdown());
