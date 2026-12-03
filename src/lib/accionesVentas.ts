"use server";
import { revalidatePath } from "next/cache";
import { q, tx } from "./db";
import { autorizada } from "./sesion";
import { PAGOS } from "./tipos";
import { esFecha, hoy } from "./ventas";

type R = { ok: boolean; error?: string };
class Aviso extends Error {}
const mal = (error: string): R => ({ ok: false, error });
const SIN = mal("Tu sesión venció. Recargá la página y volvé a entrar.");
const bien = (): R => { revalidatePath("/", "layout"); return { ok: true }; };
const entero = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
const esId = (n: unknown): n is number => entero(n, 1, 2 ** 31 - 1);
const texto = (s: unknown, max: number) => (typeof s === "string" ? s.trim().slice(0, max) : "");

export async function registrarVenta(datos: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  const d = (datos && typeof datos === "object" ? datos : {}) as Record<string, unknown>;
  const { pedidoId, fecha, descuento } = d;
  const pago = PAGOS.find((x) => x === d.pago);
  const clienta = texto(d.clienta, 80), notas = texto(d.notas, 500);
  if (pedidoId !== null && !esId(pedidoId)) return mal("Pedido inválido.");
  if (!esFecha(fecha) || fecha > hoy()) return mal("Revisá la fecha: no puede ser futura.");
  if (!pago) return mal("Elegí el medio de pago.");
  if (!entero(descuento, 0, 100_000_000)) return mal("El descuento tiene que ser un número entero.");
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50) return mal("Agregá al menos un producto.");
  const items: { id: number; cantidad: number; precio: number }[] = [];
  for (const x of d.items as unknown[]) {
    const { id, cantidad, precio } = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    if (!esId(id) || items.some((i) => i.id === id)) return mal("Hay un producto repetido o inválido.");
    if (!entero(cantidad, 1, 10_000)) return mal("Revisá las cantidades.");
    if (!entero(precio, 0, 10_000_000)) return mal("Revisá los precios.");
    items.push({ id, cantidad, precio });
  }
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  if (subtotal > 2_000_000_000) return mal("El total es demasiado grande.");
  if (descuento > subtotal) return mal("El descuento no puede superar el total.");
  items.sort((a, b) => a.id - b.id); // mismo orden siempre: evita que dos ventas se traben entre si
  try {
    await tx(async (q) => {
      if (pedidoId !== null && !(await q("delete from pedidos where id = $1 returning id", [pedidoId])).length)
        throw new Aviso("Ese pedido ya fue registrado o descartado.");
      const [v] = await q("insert into ventas (fecha, pago, clienta, notas, descuento, total) values ($1::text::date,$2,$3,$4,$5,$6) returning id",
        [fecha, pago, clienta, notas, descuento, subtotal - descuento]);
      for (const i of items) {
        const [p] = await q("select p.nombre, p.costo, x.nombre as opcion, x.stock from variantes x join productos p on p.id = x.producto_id where x.id = $1 for update of x", [i.id]);
        if (!p) throw new Aviso("Uno de los productos ya no existe.");
        if (p.stock < i.cantidad) throw new Aviso(`No alcanza el stock de ${p.nombre} (${p.opcion}): quedan ${p.stock}.`);
        await q("update variantes set stock = stock - $1::int where id = $2", [i.cantidad, i.id]);
        await q("insert into venta_items (venta_id, variante_id, producto, opcion, cantidad, precio, costo) values ($1,$2,$3,$4,$5,$6,$7)",
          [v.id, i.id, p.nombre, p.opcion, i.cantidad, i.precio, p.costo]);
      }
    });
  } catch (e) {
    if (e instanceof Aviso) return mal(e.message);
    throw e;
  }
  return bien();
}

export async function anularVenta(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Venta inválida.");
  await tx(async (q) => {
    // El bloqueo evita devolver el stock dos veces.
    if (!(await q("select 1 from ventas where id = $1 for update", [id])).length) return;
    for (const i of await q("select variante_id, cantidad from venta_items where venta_id = $1 and variante_id is not null order by variante_id", [id]))
      await q("update variantes set stock = stock + $1::int where id = $2", [i.cantidad, i.variante_id]);
    await q("delete from ventas where id = $1", [id]);
  });
  return bien();
}

export async function descartarPedido(id: unknown): Promise<R> {
  if (!(await autorizada())) return SIN;
  if (!esId(id)) return mal("Pedido inválido.");
  await q("delete from pedidos where id = $1", [id]);
  return bien();
}
