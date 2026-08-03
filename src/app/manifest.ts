import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CyberXTalk",
    short_name: "CyberXTalk",
    description: "Securely report and track cybersecurity incidents by text or voice.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B1120",
    theme_color: "#06B6D4",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
