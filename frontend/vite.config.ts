import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");
  // In production the frontend is served on the same domain as /api (via
  // Kubernetes ingress). If REACT_APP_BACKEND_URL isn't set, fall back to
  // same-origin so we never depend on knowing the deployed URL up front.
  const backendUrl = env.REACT_APP_BACKEND_URL || env.VITE_API_URL || "";
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
        react: path.resolve(__dirname, "node_modules/react"),
        "react-dom": path.resolve(__dirname, "node_modules/react-dom"),
      },
    },
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify(
        backendUrl ? `${backendUrl}/api` : "/api"
      ),
      "import.meta.env.VITE_BACKEND_URL": JSON.stringify(backendUrl),
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
      allowedHosts: true,
      hmr: {
        clientPort: 443,
        protocol: "wss",
      },
    },
  };
});
