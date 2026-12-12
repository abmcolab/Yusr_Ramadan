import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("..", import.meta.url));
await build({
  absWorkingDir: cwd,
  entryPoints: ["tests/ai-guard.test.ts"],
  outfile: "dist/ai-guard.test.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  external: ["pg-native", "pino", "pino-http"],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
const result = spawnSync(process.execPath, ["--test", "dist/ai-guard.test.mjs"], {
  cwd,
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});
process.exit(result.status ?? 1);
