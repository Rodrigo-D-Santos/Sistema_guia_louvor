// Manifesto do app (instalar na tela inicial do celular).
export function GET() {
  return Response.json(
    {
      name: "LouvorApp",
      short_name: "LouvorApp",
      lang: "pt-BR",
      start_url: "/",
      display: "standalone",
      background_color: "#f8fafc",
      theme_color: "#4c1d95",
      icons: [
        { src: "/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icone.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } },
  );
}
