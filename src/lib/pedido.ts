"use server";
import { revalidatePath } from "next/cache";
import { q } from "./db";
import { obtenerProductos } from "./productos";
import { origenVisita } from "./sesion";
import type { ItemPedido } from "./ventas";
import { ENTREGAS, PAGOS, pesos } from "./tipos";

const WHATSAPP = "5493424189963";
export type Resultado = { ok: true; url: string } | { ok: false; error: string };

// Precios y stock salen siempre del servidor: del navegador solo se aceptan ids y cantidades.
export async function prepararPedido(datos: unknown): Promise<Resultado> {
  const mal = (error: string): Resultado => ({ ok: false, error });
  const d = (datos && typeof datos === "object" ? datos : {}) as Record<string, unknown>;
  const texto = (k: string, max: number) =>
    typeof d[k] === "string" ? (d[k] as string).replace(/\s+/g, " ").trim().slice(0, max) : "";
  const nombre = texto("nombre", 80), telefono = texto("telefono", 30), direccion = texto("direccion", 160);
  const entrega = ENTREGAS.find((x) => x === d.entrega), pago = PAGOS.find((x) => x === d.pago);

  if (nombre.length < 2) return mal("Escribí tu nombre.");
  if (!/^[\d\s+()-]+$/.test(telefono) || telefono.replace(/\D/g, "").length < 8) return mal("Revisá tu teléfono.");
  if (!entrega) return mal("Elegí una forma de entrega.");
  if (entrega === "Envío en Santa Fe" && direccion.length < 5) return mal("Escribí la dirección para el envío.");
  if (!pago) return mal("Elegí un medio de pago.");
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 100) return mal("El carrito está vacío.");

  if (typeof d.clave !== "string" || !/^[0-9a-f-]{36}$/.test(d.clave)) return mal("Recargá la página y probá de nuevo.");

  const productos = await obtenerProductos();
  const vistos = new Set<string>();
  const lineas: string[] = [];
  const items: ItemPedido[] = [];
  let total = 0;
  for (const it of d.items as unknown[]) {
    const { id, cantidad } = (it && typeof it === "object" ? it : {}) as { id?: unknown; cantidad?: unknown };
    const p = productos.find((x) => x.variantes.some((v) => v.id === id));
    const v = p?.variantes.find((x) => x.id === id);
    if (!p || !v || vistos.has(v.id) || typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad < 1)
      return mal("Un producto del carrito cambió. Recargá la página y revisalo.");
    if (cantidad > v.stock) return mal(`No hay suficientes unidades de ${p.nombre}. Recargá la página y revisá el carrito.`);
    vistos.add(v.id);
    total += p.precio * cantidad;
    items.push({ variante_id: Number(v.id), producto: p.nombre, opcion: v.nombre, cantidad, precio: p.precio });
    const detalle = p.variantes.length > 1 ? ` (${v.nombre})` : "";
    lineas.push(`• ${cantidad} x ${p.nombre}${detalle}: ${pesos(p.precio * cantidad)}`);
  }
  // Freno contra pedidos falsos en masa.
  const origen = await origenVisita();
  const [n] = await q("select count(*)::int as total, (count(*) filter (where origen = $1 and clave <> $2 and creado > now() - interval '1 hour'))::int as mios from pedidos", [origen, d.clave]);
  if (n.mios >= 10 || n.total >= 500) return mal("Hay demasiados pedidos seguidos. Escribinos por Instagram o probá más tarde.");
  // La clave evita duplicar el pedido si la clienta vuelve atras y lo corrige.
  const [ped] = await q(
    `insert into pedidos (clave, origen, nombre, telefono, entrega, direccion, pago, items, total) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)
     on conflict (clave) do update set nombre=excluded.nombre, telefono=excluded.telefono, entrega=excluded.entrega, direccion=excluded.direccion,
     pago=excluded.pago, items=excluded.items, total=excluded.total returning id`,
    [d.clave, origen, nombre, telefono, entrega, entrega === "Envío en Santa Fe" ? direccion : "", pago, JSON.stringify(items), total]);
  revalidatePath("/admin", "layout");
  const envio = entrega === "Envío en Santa Fe";
  const mensaje = [
    "¡Hola Charis! Quiero hacer este pedido (n.º " + ped.id + "):", "", ...lineas, "",
    `*Total: ${pesos(total)}*${envio ? " (más envío, a coordinar)" : ""}`, "",
    `Nombre: ${nombre}`, `Teléfono: ${telefono}`, `Entrega: ${entrega}`,
    ...(envio ? [`Dirección: ${direccion}`] : []), `Pago: ${pago}`,
  ].join("\n");
  return { ok: true, url: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}` };
}
