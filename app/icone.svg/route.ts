// Ícone do app: nota musical dourada sobre roxo (mesmo do cabeçalho).
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#4c1d95"/><path d="M336 112v208a56 56 0 1 1-32-50.6V176l-128 32v144a56 56 0 1 1-32-50.6V160z" fill="#fcd34d"/></svg>`;

export function GET() {
  return new Response(SVG, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
