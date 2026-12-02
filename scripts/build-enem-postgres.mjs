import { build } from "vite";

await build({
  configFile: false,
  envDir: false,
  build: {
    outDir: ".output/enem-postgres",
    lib: { entry: "backend/enem/api.ts", formats: ["es"], fileName: () => "api.mjs" },
    rollupOptions: {
      external: (id) => id.startsWith("node:") || ["postgres", "zod", "nodemailer"].includes(id),
    },
    minify: false,
    sourcemap: false,
  },
});
