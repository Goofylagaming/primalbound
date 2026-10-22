import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({plugins:[react()],base:"./",build:{outDir:"dist",manifest:"build-manifest.json",target:"es2020"}});
