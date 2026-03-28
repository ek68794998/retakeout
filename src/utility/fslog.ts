import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const logPath = join(process.cwd(), "retakeout.log");

writeFileSync(logPath, "");

let buffer: string[] = [];
let flushTimer: NodeJS.Timeout | null = null;

const flush = () => {
  if (buffer.length === 0) {
    return;
  }

  appendFileSync(logPath, buffer.join(""));
  buffer = [];
};

const startBuffering = (intervalMs = 500) => {
  if (flushTimer) {
    return;
  }

  flushTimer = setInterval(flush, intervalMs);
};

const stopBuffering = () => {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }

  flush();
};

const write = (level: string, message: string) => {
  buffer.push(`[${level}] ${message}\n`);
};

export const fslog = {
  debug: (message: string) => write("D", message),
  error: (message: string) => write("E", message),
  flush,
  info: (message: string) => write("I", message),
  startBuffering,
  stopBuffering,
  warning: (message: string) => write("W", message),
};
