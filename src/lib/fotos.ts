import "server-only";
import { azar } from "./cripto";

const LOCAL = /^\/fotos\/[0-9a-f]{32}\.webp$/;
const BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/fotos\/[0-9a-f]{32}\.webp$/i;
export const fotoValida = (u: unknown): u is string =>
  typeof u === "string" && (LOCAL.test(u) || BLOB.test(u) || /^\/ejemplos\/[a-z]+-[12]\.svg$/.test(u));

export async function guardarFoto(entrada: Buffer) {
  const sharp = (await import("sharp")).default;
  const datos = await sharp(entrada, { limitInputPixels: 40_000_000 }).rotate()
    .resize({ width: 1400, height: 1750, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const nombre = `${azar(16)}.webp`;
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    return (await put(`fotos/${nombre}`, datos, { access: "public", contentType: "image/webp", addRandomSuffix: false })).url;
  }
  if (process.env.VERCEL) throw new Error("Falta conectar las fotos (Vercel Blob)");
  const fs = await import("node:fs/promises");
  await fs.mkdir(".datos/fotos", { recursive: true });
  await fs.writeFile(`.datos/fotos/${nombre}`, datos);
  return `/fotos/${nombre}`;
}

export async function borrarFotos(urls: string[]) {
  for (const u of urls) try {
    if (BLOB.test(u)) await (await import("@vercel/blob")).del(u);
    else if (LOCAL.test(u)) await (await import("node:fs/promises")).unlink(`.datos${u}`);
  } catch (e) { console.error("No se pudo borrar una foto", e); }
}
