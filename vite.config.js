import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Repo is served at https://<user>.github.io/Flaggy/ on GitHub Pages,
  // so assets must resolve under /Flaggy/. Harmless for local `npm run dev`.
  base: "/Flaggy/",
});
