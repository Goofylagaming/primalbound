import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {codeOnlyManifestPlugin} from "./scripts/lib/code-only-manifest.mjs";
export default defineConfig({plugins:[react(),codeOnlyManifestPlugin()],base:"./",build:{outDir:"dist",manifest:"build-manifest.json",target:"es2020"}});
