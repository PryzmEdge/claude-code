import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Service worker + manifest are hand-written in /public so we can add custom
// push handlers. The SW is served as-is at /sw.js and registered in main.jsx.
export default defineConfig({
  plugins: [react()],
});
