import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  experimental: {
    externalDir: true
  },
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.modules = [
      ...(config.resolve.modules || []),
      path.resolve(__dirname, "node_modules"),
      path.resolve(__dirname, "..", "node_modules")
    ];
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "cross-fetch": require.resolve("cross-fetch"),
      ethers: require.resolve("ethers")
    };
    return config;
  }
};

export default nextConfig;
