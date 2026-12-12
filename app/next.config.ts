import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Member downloads are read from disk at request time; ship them with that route.
  outputFileTracingIncludes: { "/app/downloads/[file]": ["./content/downloads/**"] },
};

export default nextConfig;
