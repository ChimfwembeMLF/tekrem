import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";

// Replaces the former `@lovable.dev/vite-tanstack-config` preset with the plugins it wrapped:
// Tailwind, tsconfig path aliases, TanStack Start (+ Nitro on build), and React.
const srcDir = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig(async ({ command }) => {
  const plugins = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Redirect the bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
      // Block importing server-only modules from client code.
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    viteReact(),
  ];

  // Nitro produces the deployable server bundle; it is only needed for `vite build`.
  if (command === "build") {
    const { nitro } = await import("nitro/vite");
    plugins.splice(3, 0, nitro());
  }

  return {
    server: {
      host: "::",
      port: 8080,
      strictPort: true,
      // Dev only: forward API calls to the NestJS api so the refresh cookie stays same-origin.
      // `timeout`/`proxyTimeout` are generous so long AI calls (e.g. doc generation, up to ~180s)
      // return the real response instead of a proxy-level "internal server error".
      proxy: {
        "/api": {
          target: process.env.API_PROXY_TARGET ?? "http://localhost:8000",
          changeOrigin: true,
          timeout: 300_000,
          proxyTimeout: 300_000,
        },
      },
    },
    resolve: {
      alias: { "@": srcDir },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
    },
    plugins,
  };
});
