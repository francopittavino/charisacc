import { guardarFoto } from "@/lib/fotos";
import { autorizada } from "@/lib/sesion";

const MAX = 4_000_000;
export async function POST(req: Request) {
  const error = (m: string, status: number) => Response.json({ error: m }, { status });
  if (!(await autorizada())) return error("Tu sesión venció. Volvé a entrar.", 401);
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return error("La foto es muy pesada.", 413);
  const datos = Buffer.from(await req.arrayBuffer());
  if (!datos.length || datos.length > MAX) return error("La foto es muy pesada o está vacía.", 413);
  try {
    const { format } = await (await import("sharp")).default(datos).metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return error("Ese archivo no es una foto válida.", 400);
  } catch { return error("Ese archivo no es una foto válida.", 400); }
  try { return Response.json({ url: await guardarFoto(datos) }); }
  catch (e) { console.error(e); return error("No se pudo guardar la foto.", 500); }
}
