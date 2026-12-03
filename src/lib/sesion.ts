import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { azar, coincide, sha } from "./cripto";
import { q } from "./db";

const COOKIE = "charis_sesion";
const DIAS = 7;

export async function haySesion() {
  const t = (await cookies()).get(COOKIE)?.value;
  return !!t && (await q("select 1 from sesiones where token = $1 and vence > now()", [sha(t)])).length > 0;
}
export const pinInicial = async () => (await q("select 1 from config where clave = 'pin_inicial'")).length > 0;
export const autorizada = async () => (await haySesion()) && !(await pinInicial());
// Para las paginas del panel.
export async function exigir() { if (!(await autorizada())) redirect("/admin"); }

export async function abrirSesion() {
  const t = azar();
  await q("delete from sesiones where vence < now()");
  await q(`insert into sesiones values ($1, now() + interval '${DIAS} days')`, [sha(t)]);
  (await cookies()).set(COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: DIAS * 86400 });
}
export async function cerrarSesion() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) await q("delete from sesiones where token = $1", [sha(t)]);
  c.delete(COOKIE);
}

export async function origenVisita() {
  const h = await headers();
  return sha(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local");
}

// 5 errores por conexion (o 30 en total) bloquean 15 minutos.
// El intento se anota antes de verificar, para que no sirva probar muchos a la vez.
export async function probarPin(pin: string): Promise<"bien" | "mal" | "bloqueado"> {
  const origen = await origenVisita();
  await q("delete from intentos where cuando < now() - interval '15 minutes'");
  const [yo] = await q("insert into intentos (origen) values ($1) returning id", [origen]);
  const [n] = await q("select count(*)::int as total, (count(*) filter (where origen = $1))::int as mios from intentos", [origen]);
  if (n.mios > 5 || n.total > 30) {
    await q("delete from intentos where id = $1", [yo.id]);
    return "bloqueado";
  }
  const [c] = await q("select valor from config where clave = 'pin'");
  if (!(await coincide(pin, c.valor))) return "mal";
  await q("delete from intentos where origen = $1", [origen]);
  return "bien";
}
