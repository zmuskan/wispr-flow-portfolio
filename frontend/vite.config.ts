/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Netlify already publishes frontend/build, so the output folder keeps its name.
  build: { outDir: "build", target: "es2022", chunkSizeWarningLimit: 1100 },
  server: { port: 3000 },
  preview: { port: 3000 },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
