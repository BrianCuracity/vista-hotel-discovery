import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5000,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/__mockup": {
        target: "http://127.0.0.1:23636",
        ws: true,
      },
    },
    watch: { ignored: ["**/generated-artifacts/**"] },
  },
});