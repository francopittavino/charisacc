import Link from "next/link";
import { Anular } from "@/components/BotonesVenta";
import { Menu } from "@/components/Menu";
import { exigir } from "@/lib/sesion";
import { pesos } from "@/lib/tipos";
import { costoDe, fechaCorta, periodo, resumen, ventas } from "@/lib/ventas";

export default async function Ventas({ searchParams }: { searchParams: Promise<Record<string, unknown>> }) {
  await exigir();
  const s = await searchParams;
  const { desde, hasta } = periodo(s.desde, s.hasta);
  const lista = await ventas(desde, hasta);
  const r = resumen(lista);
  return <><Menu /><main>
    <div className="fila"><h1>Ventas</h1><Link className="boton" href="/admin/ventas/nueva">+ Nueva</Link></div>
    <form className="rango" key={desde + hasta}>
      <label>Desde<input type="date" name="desde" defaultValue={desde} /></label>
      <label>Hasta<input type="date" name="hasta" defaultValue={hasta} /></label>
      <button className="enlace">Filtrar</button>
    </form>
    <dl className="resumen">
      <div><dt>Total vendido</dt><dd>{pesos(r.total)}</dd></div>
      <div><dt>Ganancia</dt><dd>{pesos(r.ganancia)}</dd></div>
      <div><dt>Ventas</dt><dd>{r.cantidad}</dd></div>
    </dl>
    {r.sinCosto && <p className="aviso">Hay productos sin costo cargado: la ganancia real es menor.</p>}
    {r.top.length > 0 && <section><h2>Más vendidos</h2><ol className="top">{r.top.map(([n, c]) => <li key={n}><span>{n}</span><b>{c}</b></li>)}</ol></section>}
    <section>
      <div className="fila"><h2>Historial</h2>{lista.length > 0 && <a className="enlace" href={`/admin/ventas/descargar?desde=${desde}&hasta=${hasta}`}>Descargar para Excel</a>}</div>
      {!lista.length && <p>No hay ventas en este período.</p>}
      <ul className="tarjetas">{lista.map((v) => (
        <li key={v.id}>
          <div className="fila"><b>{v.clienta || "Sin nombre"}</b><small>{fechaCorta(v.fecha)} · {v.pago}</small></div>
          <ul>{v.items.map((i, k) => <li key={k}>{i.cantidad} x {i.producto} ({i.opcion}): {pesos(i.precio * i.cantidad)}</li>)}</ul>
          {v.descuento > 0 && <p>Descuento: {pesos(v.descuento)}</p>}
          {v.notas && <p className="notas">{v.notas}</p>}
          <p className="precio">{pesos(v.total)} <small>Ganancia: {pesos(v.total - costoDe(v))}</small></p>
          <Anular id={v.id} />
        </li>
      ))}</ul>
    </section>
  </main></>;
}
