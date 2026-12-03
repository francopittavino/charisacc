"use server";
import { revalidatePath } from "next/cache";
import { hashear } from "./cripto";
import { q, tx } from "./db";
import type { Piedra } from "./piedras";
import { borrarFotos, fotoValida } from "./fotos";
import { abrirSesion, autorizada, cerrarSesion, haySesion, probarPin } from "./sesion";

type R = { ok: boolean; error?: string };
const mal = (error: string): R => ({ ok: false, error });
const SIN = mal("Tu sesión venció. Recargá la página y volvé a entrar.");
const BLOQUEO = "Demasiados intentos. Esperá 15 minutos y probá de nuevo.";
const bien = (): R => { revalidatePath("/", "layout"); return { ok: true }; };
const esId = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 2 ** 31;
const monto = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 100_000_000;
const texto = (s: unknown, max: number) => (typeof s === "string" ? s.trim().slice(0, max) : "");
const esPin = (s: unknown): s is string => typeof s === "string" && /^\d{4,12}$/.test(s);

export async function entrar(pin: unknown): Promise<R> {
  if (!esPin(pin)) return mal("El PIN son solo números.");
  const r = await probarPin(pin);
  if (r !== "bien") return mal(r === "mal" ? "PIN incorrecto." : BLOQUEO);
  await abrirSesion();
  return bien();
}

export async function salir() { await cerrarSesion(); return bien(); }

export async function cambiarPin(actual: unknown, nuevo: unknown): Promise<R> {
  if (!(await haySesion())) return SIN;
  if (!esPin(actual)) return mal("Escribí tu PIN actual.");
  if (!esPin(nuevo) || nuevo.length < 6) return mal("El PIN nuevo tiene que tener entre 6 y 12 números.");
  if (/^(\d)\1+$/.test(nuevo) || "01234567890123".includes(nuevo) || "98765432109876".includes(nuevo)) return mal("Ese PIN es muy fácil de adivinar. Elegí otro.");
  const r = await probarPin(actual);
  if (r !== "bien") return mal(r === "mal" ? "El PIN actual no es correcto." : BLOQUEO);
  const hash = await hashear(nuevo);
  await tx(async (q) => {
    await q("update config set valor = $1 where clave = 'pin'", [hash]);
    await q("delete from config where clave = 'pin_inicial'");
    await q("delete from sesiones"); // cierra el panel en otros dispositivos
  });
  await abrirSesion();
  return bien();
}

export async function guardarCategoria(id: unknown, nombre: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  const n = texto(nombre, 40);
  if (!n) return mal("Escribí un nombre.");
  if (id !== null && !esId(id)) return mal("Categoría inválida.");
  if ((await q("select 1 from categorias where lower(nombre) = lower($1) and id <> $2", [n, id ?? 0])).length) return mal("Ya existe esa categoría.");
  if (id === null) await q("insert into categorias (nombre) values ($1)", [n]);
  else await q("update categorias set nombre = $1 where id = $2", [n, id]);
  return bien();
}

export async function borrarCategoria(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Categoría inválida.");
  const r = await q("delete from categorias c where id = $1 and not exists (select 1 from productos p where p.categoria_id = c.id) returning id", [id]);
  return r.length ? bien() : mal("Tiene productos. Pasalos a otra categoría primero.");
}

export async function guardarTamano(id: unknown, nombre: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  const n = texto(nombre, 40);
  if (!n) return mal("Escribí un nombre.");
  if (id !== null && !esId(id)) return mal("Tamaño inválido.");
  if ((await q("select 1 from tamanos where lower(nombre) = lower($1) and id <> $2", [n, id ?? 0])).length) return mal("Ya existe ese tamaño.");
  if (id === null) await q("insert into tamanos (nombre) values ($1)", [n]);
  else await tx(async (q) => {
    // El nombre nuevo pasa tambien a los productos que lo usan.
    const [t] = await q("select nombre from tamanos where id = $1 for update", [id]);
    if (!t) return;
    await q("update tamanos set nombre = $1 where id = $2", [n, id]);
    await q("update productos set tamano = $1 where tamano = $2", [n, t.nombre]);
  });
  return bien();
}

export async function borrarTamano(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Tamaño inválido.");
  const r = await q("delete from tamanos t where id = $1 and not exists (select 1 from productos p where p.tamano = t.nombre) returning id", [id]);
  return r.length ? bien() : mal("Hay productos con ese tamaño. Cambialos primero.");
}

export async function guardarPiedra(id: unknown, nombre: unknown, significado: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  const n = texto(nombre, 40), s = texto(significado, 300);
  if (!n) return mal("Escribí el nombre de la piedra.");
  if (id !== null && !esId(id)) return mal("Piedra inválida.");
  if ((await q("select 1 from piedras where lower(nombre) = lower($1) and id <> $2", [n, id ?? 0])).length) return mal("Ya existe esa piedra.");
  if (id === null) await q("insert into piedras (nombre, significado) values ($1, $2)", [n, s]);
  else await tx(async (q) => {
    const [vieja] = await q("select nombre, significado from piedras where id = $1 for update", [id]);
    if (!vieja) return;
    await q("update piedras set nombre = $1, significado = $2 where id = $3", [n, s, id]);
    // Actualiza los productos, salvo el significado que se haya escrito a mano en alguno.
    for (const p of await q("select id, piedras from productos for update")) {
      const lista = p.piedras as Piedra[];
      if (!lista.some((x) => x.nombre === vieja.nombre)) continue;
      if (n.toLowerCase() !== vieja.nombre.toLowerCase() && lista.some((x) => x.nombre.toLowerCase() === n.toLowerCase())) continue;
      const nueva = lista.map((x) => (x.nombre === vieja.nombre ? { nombre: n, significado: x.significado === vieja.significado ? s : x.significado } : x));
      await q("update productos set piedras = $1::jsonb where id = $2", [JSON.stringify(nueva), p.id]);
    }
  });
  return bien();
}

export async function borrarPiedra(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Piedra inválida.");
  await q("delete from piedras where id = $1", [id]);
  return bien();
}

const aSlug = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "producto";

export async function guardarProducto(datos: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  const d = (datos && typeof datos === "object" ? datos : {}) as Record<string, unknown>;
  const id = d.id;
  if (id !== null && !esId(id)) return mal("Producto inválido.");
  const nombre = texto(d.nombre, 80), descripcion = texto(d.descripcion, 1000);
  const { precio, costo, categoria_id: cat, visible, fotos, variantes } = d;
  if (!nombre) return mal("Escribí el nombre.");
  if (!monto(precio) || precio === 0) return mal("El precio tiene que ser un número entero mayor que cero.");
  if (costo !== null && !monto(costo)) return mal("El costo tiene que ser un número entero.");
  if (!esId(cat) || !(await q("select 1 from categorias where id = $1", [cat])).length) return mal("Elegí una categoría.");
  if (typeof visible !== "boolean") return mal("Dato inválido.");
  if (!Array.isArray(fotos) || fotos.length > 8 || !fotos.every(fotoValida)) return mal("Revisá las fotos (máximo 8).");
  if (!fotos.length) return mal("Agregá al menos una foto.");
  if (!Array.isArray(variantes) || !variantes.length || variantes.length > 30) return mal("Agregá al menos una opción con su stock.");
  const tamano = texto(d.tamano, 40);
  if (tamano && !(await q("select 1 from tamanos where nombre = $1", [tamano])).length) return mal("Elegí un tamaño de la lista.");
  const medida = texto(d.medida, 30);
  if (!Array.isArray(d.piedras) || d.piedras.length > 10) return mal("Podés cargar hasta 10 piedras.");
  const piedras: Piedra[] = [];
  for (const x of d.piedras as unknown[]) {
    const y = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const n = texto(y.nombre, 40), significado = texto(y.significado, 300);
    if (!n && !significado) continue;
    if (!n) return mal("Escribí el nombre de cada piedra.");
    if (piedras.some((z) => z.nombre.toLowerCase() === n.toLowerCase())) return mal("Hay una piedra repetida.");
    piedras.push({ nombre: n, significado });
  }
  const vs: { id: number | null; nombre: string; stock: number; antes: number }[] = [];
  for (const x of variantes as unknown[]) {
    const v = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const n = texto(v.nombre, 40) || (variantes.length === 1 ? "Único" : "");
    const entero = (k: unknown): k is number => Number.isInteger(k) && (k as number) >= 0 && (k as number) <= 100_000;
    if (!n) return mal("Cada opción necesita un nombre.");
    if (!entero(v.stock) || !entero(v.antes)) return mal("El stock tiene que ser un número entero.");
    if (v.id !== null && !esId(v.id)) return mal("Opción inválida.");
    if (vs.some((y) => y.nombre.toLowerCase() === n.toLowerCase() || (v.id !== null && y.id === v.id))) return mal("Hay dos opciones iguales.");
    vs.push({ id: v.id as number | null, nombre: n, stock: v.stock, antes: v.antes });
  }
  const viejas = await tx(async (q) => {
    let pid: number, antes: string[] = [];
    if (id === null) {
      let slug = aSlug(nombre);
      if ((await q("select 1 from productos where slug = $1", [slug])).length) slug += `-${Date.now().toString(36)}`;
      pid = (await q("insert into productos (slug, nombre, descripcion, categoria_id, precio, costo, visible, fotos, piedras, tamano, medida) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10,$11) returning id",
        [slug, nombre, descripcion, cat, precio, costo, visible, JSON.stringify(fotos), JSON.stringify(piedras), tamano, medida]))[0].id;
    } else {
      const [p] = await q("select fotos from productos where id = $1 for update", [id]);
      if (!p) return null;
      pid = id; antes = p.fotos;
      await q("update productos set nombre=$1, descripcion=$2, categoria_id=$3, precio=$4, costo=$5, visible=$6, fotos=$7::jsonb, piedras=$8::jsonb, tamano=$9, medida=$10 where id=$11",
        [nombre, descripcion, cat, precio, costo, visible, JSON.stringify(fotos), JSON.stringify(piedras), tamano, medida, id]);
    }
    const quedan = vs.filter((v) => v.id !== null).map((v) => v.id);
    for (const x of await q("select id from variantes where producto_id = $1", [pid]))
      if (!quedan.includes(x.id)) await q("delete from variantes where id = $1", [x.id]);
    for (const [i, v] of vs.entries()) {
      // Se suma la diferencia: si hubo una venta mientras se editaba, no se pisa.
      if (v.id !== null) await q("update variantes set nombre=$1, stock=greatest(0, stock + $2::int), orden=$3 where id=$4 and producto_id=$5", [v.nombre, v.stock - v.antes, i, v.id, pid]);
      else await q("insert into variantes (producto_id, nombre, stock, orden) values ($1,$2,$3,$4)", [pid, v.nombre, v.stock, i]);
    }
    return antes;
  });
  if (!viejas) return mal("Ese producto ya no existe.");
  await borrarFotos(viejas.filter((f) => !fotos.includes(f)));
  return bien();
}

export async function cambiarVisible(id: unknown, visible: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id) || typeof visible !== "boolean") return mal("Dato inválido.");
  await q("update productos set visible = $1 where id = $2", [visible, id]);
  return bien();
}

export async function borrarProducto(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Producto inválido.");
  const [p] = await q("delete from productos where id = $1 returning fotos", [id]);
  if (p) await borrarFotos(p.fotos);
  return bien();
}
