import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/**
 * Static build: no proxy, no API base, no map key, no AI key.
 *
 * `base` defaults to "./" so the bundle works from any sub-path (a GitHub Pages
 * project page, a CDN folder, a file server) without a rebuild; override with
 * VITE_STATIC_BASE when an absolute base is required.
 */
export default defineConfig({
  plugins: [vue()],
  // The documented place for keys is the repo root .env.local (see .env.example).
  envDir: "../../",
  base: process.env.VITE_STATIC_BASE ?? "./",
  build: {
    outDir: "dist-static",
    emptyOutDir: true,
    rollupOptions: {
      input: "static.html",
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
