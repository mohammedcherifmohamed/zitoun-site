// Serve the static storefront (public/index.html) at "/"
export default {
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/index.html" }] };
  },
};
