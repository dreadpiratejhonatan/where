import type { NextConfig } from "next";

/** Deploy em jhonatanribeiro.com/where (HostGator / pasta pública). */
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/where",
  assetPrefix: "/where",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
