import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),

      VitePWA({
        // UpdateNotice asks first. Until then the old version keeps its own files and keeps working.
        registerType: "prompt",
        // The street map engine is large and useless offline. Load it only when a map is opened.
        workbox: { globIgnores: ["**/streetLayer-*"] },

        manifest: {
          name: "Jejak Makan",
          short_name: "Jejak Makan",
          description: "Jurnal makan keluarga: pilih tempat, pergi, rekod",
          lang: "ms",
          theme_color: "#c23a05",
          background_color: "#ffffff",
          display: "standalone",
          start_url: "/",
          scope: "/",
          // Lets the page ask Chrome on Android whether this app is already installed.
          related_applications: [{ platform: "webapp", url: "/manifest.webmanifest" }],

          // Give a changed icon a new file name. Some browsers only notice a new address.
          icons: [
            {
              src: "/icon-192.png",
              sizes: "192x192",
              type: "image/png",
            },
            {
              src: "/icon-512.png",
              sizes: "512x512",
              type: "image/png",
            },
            {
              // Full colour to the edges, so Android can cut its own shape.
              src: "/icon-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
      }),
    ],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },

    server: {
      hmr: process.env.DISABLE_HMR !== "true",
      watch: process.env.DISABLE_HMR === "true" ? null : {},
    },
  };
});
