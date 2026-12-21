import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // On GitHub Pages the repo sits at /Flaggy/. Locally we want the root.
  base: process.env.NODE_ENV === "production" ? "/Flaggy/" : "/",
});
