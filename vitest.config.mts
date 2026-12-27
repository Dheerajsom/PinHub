import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Past 8 workers the suite gains a few seconds but doubles its memory. Smaller
// machines, CI runners included, keep Vitest's own default.
const maxWorkers = availableParallelism() > 8 ? 8 : undefined;

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    maxWorkers,
    include: ["test/**/*.test.{ts,tsx}"],
  },
});
