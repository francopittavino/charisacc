import { autorizada } from "@/lib/sesion";
import { fechaCorta, periodo, ventas } from "@/lib/ventas";

// El apostrofo evita que Excel ejecute como formula un texto escrito por una clienta.
const celda = (x: string | number) => typeof x === "number" ? String(x) : `"${(/^[\s]*[=+\-@]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"`;

export async function GET(req: Request) {
  if (!(await autorizada())) return new Response("Volvé a entrar al panel.", { status: 401 });
  const u = new URL(req.url).searchParams;
  const { desde, hasta } = periodo(u.get("desde"), u.get("hasta"));
  const filas: (string | number)[][] = [["Venta", "Fecha", "Clienta", "Medio de pago", "Producto", "Opción", "Cantidad", "Precio unitario", "Subtotal", "Costo unitario", "Descuento de la venta", "Total de la venta", "Notas"]];
  for (const v of await ventas(desde, hasta))
    v.items.forEach((i, k) => filas.push([v.id, fechaCorta(v.fecha), v.clienta, v.pago, i.producto, i.opcion, i.cantidad, i.precio, i.precio * i.cantidad, i.costo ?? "",
      // Solo en la primera fila de cada venta, para poder sumar la columna.
      k ? "" : v.descuento, k ? "" : v.total, k ? "" : v.notas]));
  return new Response("\ufeff" + filas.map((f) => f.map(celda).join(";")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ventas-${desde}-a-${hasta}.csv"`, "cache-control": "no-store" } });
}
