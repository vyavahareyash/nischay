import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import path from "node:path";

// Local dev reads the repo-root .env that docker compose uses, so there's one key file.
// Doesn't override vars already set; absent inside Docker, where compose injects env instead.
const rootEnv = path.resolve(process.cwd(), "../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = { output: "standalone" };

export default nextConfig;
