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
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5575",
        changeOrigin: false,
      },
    },
  },
});
