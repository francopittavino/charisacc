import { readFile } from "node:fs/promises";
// Solo en la computadora: en Vercel las fotos estan en Blob.
export async function GET(_: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const { nombre } = await params;
  if (process.env.VERCEL || !/^[0-9a-f]{32}\.webp$/.test(nombre)) return new Response(null, { status: 404 });
  try {
    return new Response(new Uint8Array(await readFile(`.datos/fotos/${nombre}`)), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } });
  } catch { return new Response(null, { status: 404 }); }
}
