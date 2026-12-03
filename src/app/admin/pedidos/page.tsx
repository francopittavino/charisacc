import Link from "next/link";
import { Descartar } from "@/components/BotonesVenta";
import { Menu } from "@/components/Menu";
import { exigir } from "@/lib/sesion";
import { pesos } from "@/lib/tipos";
import { pedidos } from "@/lib/ventas";

export default async function Pedidos() {
  await exigir();
  const lista = await pedidos();
  return <><Menu /><main>
    <h1>Pedidos</h1>
    {!lista.length && <p>No hay pedidos pendientes.</p>}
    <ul className="tarjetas">{lista.map((p) => (
      <li key={p.id}>
        <div className="fila"><b>n.º {p.id} · {p.nombre}</b><small>{p.cuando}</small></div>
        <ul>{p.items.map((i) => <li key={i.variante_id}>{i.cantidad} x {i.producto} ({i.opcion})</li>)}</ul>
        <p>{p.entrega}{p.direccion && `: ${p.direccion}`} · {p.pago}</p>
        <p><a href={`tel:${p.telefono.replace(/[^\d+]/g, "")}`}>{p.telefono}</a></p>
        <p className="precio">{pesos(p.total)}</p>
        <div className="acciones"><Link className="boton" href={`/admin/ventas/nueva?pedido=${p.id}`}>Pasar a venta</Link><Descartar id={p.id} /></div>
      </li>
    ))}</ul>
  </main></>;
}
