import { notFound } from "next/navigation";
import { FormVenta, type Inicial } from "@/components/FormVenta";
import { Menu } from "@/components/Menu";
import { productosAdmin } from "@/lib/productos";
import { exigir } from "@/lib/sesion";
import { hoy, pedido } from "@/lib/ventas";

export default async function Nueva({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  await exigir();
  const { pedido: n } = await searchParams;
  const opciones = (await productosAdmin()).flatMap((p) => p.variantes.map((v) => ({
    id: Number(v.id), texto: p.variantes.length > 1 ? `${p.nombre} (${v.nombre})` : p.nombre, precio: p.precio, stock: v.stock })));
  let inicial: Inicial | null = null, faltan = false;
  if (n !== undefined) {
    const p = /^\d{1,9}$/.test(n) ? await pedido(Number(n)) : undefined;
    if (!p) notFound();
    const items = p.items.filter((i) => opciones.some((o) => o.id === i.variante_id));
    faltan = items.length < p.items.length;
    inicial = { pedidoId: p.id, clienta: p.nombre, pago: p.pago, notas: [`Pedido n.º ${p.id}`, p.entrega, p.direccion].filter(Boolean).join(" · "),
      items: items.map((i) => ({ id: i.variante_id, cantidad: i.cantidad, precio: i.precio })) };
  }
  return <><Menu /><main><h1>{inicial ? "Pasar a venta" : "Nueva venta"}</h1>
    {faltan && <p className="aviso">Algunos productos del pedido ya no existen.</p>}
    <FormVenta opciones={opciones} hoy={hoy()} inicial={inicial} /></main></>;
}
