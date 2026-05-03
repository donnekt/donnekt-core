import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
import { resolve } from "path";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@inconnect/shared": resolve(
        __dirname,
        "../../packages/shared/constants.js",
      ),
      "@inconnect/shared/utils": resolve(
        __dirname,
        "../../packages/shared/utils.js",
      ),
    },
  },
  build: {
    target: "es2022",
    minify: "esbuild",
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/vue") ||
            id.includes("node_modules/vue-router") ||
            id.includes("node_modules/pinia")
          ) {
            return "vue-vendor";
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://127.0.0.1:5575", changeOrigin: false },
      "/robots.txt": { target: "http://127.0.0.1:5575", changeOrigin: false },
      "/llms.txt": { target: "http://127.0.0.1:5575", changeOrigin: false },
      "/sitemap.xml": { target: "http://127.0.0.1:5575", changeOrigin: false },
    },
  },
});
