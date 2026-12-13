import { spawn } from "node:child_process";
import path from "node:path";

const args = process.argv.slice(2);
let port = process.env.PORT || "3000";

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg.startsWith("--port=")) {
    port = arg.split("=")[1] || port;
  } else if ((arg === "--port" || arg === "-p") && args[i + 1]) {
    port = args[i + 1];
    i += 1;
  }
}

const nextBin = path.resolve(import.meta.dirname, "../node_modules/.bin/next");
const child = spawn(nextBin, ["dev", "-p", port, "-H", "0.0.0.0"], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
  },
});

const shutdown = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
