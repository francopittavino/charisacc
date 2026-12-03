import "server-only";
import { q } from "./db";

export type ItemPedido = { variante_id: number; producto: string; opcion: string; cantidad: number; precio: number };
export type Pedido = { id: number; nombre: string; telefono: string; entrega: string; direccion: string; pago: string; items: ItemPedido[]; total: number; cuando: string };
export type ItemVenta = { producto: string; opcion: string; cantidad: number; precio: number; costo: number | null };
export type Venta = { id: number; fecha: string; pago: string; clienta: string; notas: string; descuento: number; total: number; items: ItemVenta[] };

const PED = `select id, nombre, telefono, entrega, direccion, pago, items, total,
  to_char(creado at time zone 'America/Argentina/Buenos_Aires', 'DD/MM HH24:MI') as cuando from pedidos`;
export const pedidos = () => q<Pedido>(`${PED} order by id desc`);
export const pedido = async (id: number) => (await q<Pedido>(`${PED} where id = $1`, [id]))[0];
export const cuantosPedidos = async () => (await q("select count(*)::int as n from pedidos"))[0].n as number;

export const ventas = (desde: string, hasta: string) => q<Venta>(
  `select v.id, to_char(v.fecha, 'YYYY-MM-DD') as fecha, v.pago, v.clienta, v.notas, v.descuento, v.total,
   (select json_agg(json_build_object('producto', i.producto, 'opcion', i.opcion, 'cantidad', i.cantidad, 'precio', i.precio, 'costo', i.costo) order by i.id)
    from venta_items i where i.venta_id = v.id) as items
   from ventas v where v.fecha between $1::text::date and $2::text::date order by v.fecha desc, v.id desc`, [desde, hasta]);

export const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const esFecha = (s: unknown): s is string => {
  if (typeof s !== "string" || !/^20\d\d-\d\d-\d\d$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(+d) && d.toISOString().startsWith(s);
};
export const fechaCorta = (s: string) => s.split("-").reverse().join("/");
// Si no hay filtro, muestra el mes actual.
export function periodo(desde: unknown, hasta: unknown) {
  const h = hoy();
  return { desde: esFecha(desde) ? desde : `${h.slice(0, 8)}01`, hasta: esFecha(hasta) ? hasta : h };
}
export const costoDe = (v: Venta) => v.items.reduce((s, i) => s + (i.costo ?? 0) * i.cantidad, 0);

export function resumen(lista: Venta[]) {
  const porProducto = new Map<string, number>();
  let total = 0, costo = 0, sinCosto = false;
  for (const v of lista) {
    total += v.total; costo += costoDe(v);
    for (const i of v.items) {
      porProducto.set(i.producto, (porProducto.get(i.producto) ?? 0) + i.cantidad);
      if (i.costo === null) sinCosto = true;
    }
  }
  return { total, ganancia: total - costo, sinCosto, cantidad: lista.length, top: [...porProducto].sort((a, b) => b[1] - a[1]).slice(0, 5) };
}
