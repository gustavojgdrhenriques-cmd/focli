// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";
import { fileURLToPath } from "node:url";
import { withNativeWindowsRoot } from "./scripts/mcp-vite-windows-root";

export default defineConfig({
  vite: {
    server: {
      proxy:
        process.env["VITE_ENEM_SELF_HOSTED"] === "true"
          ? {
              "/api/enem": {
                target: "http://127.0.0.1:55442",
                rewrite: (path) => path.replace(/^\/api\/enem/, ""),
              },
            }
          : {},
    },
    plugins: [withNativeWindowsRoot(mcpPlugin())],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("lucide-react")) {
              return "lucide-icons";
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        "entities/lib/decode.js": fileURLToPath(
          new URL("./node_modules/entities/lib/decode.js", import.meta.url),
        ),
        "entities/lib/encode.js": fileURLToPath(
          new URL("./node_modules/entities/lib/encode.js", import.meta.url),
        ),
        entities: fileURLToPath(new URL("./node_modules/entities", import.meta.url)),
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
