"use client";
import { useRef, useState } from "react";
import { prepararPedido } from "@/lib/pedido";
import { ENTREGAS, PAGOS, pesos } from "@/lib/tipos";
import { Cantidad, useCarrito } from "./Carrito";
import { useVistas } from "./Vistas";

export function Compra() {
  const { listo, lineas, total, ajustado, poner, vaciar } = useCarrito();
  const { abrirProducto, cerrar } = useVistas();
  const [entrega, setEntrega] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const clave = useRef("");
  const [url, setUrl] = useState("");
  const [firmaPedido, setFirmaPedido] = useState("");
  const [enviado, setEnviado] = useState(false);
  const firma = JSON.stringify(lineas.map((l) => [l.variante.id, l.cantidad, l.producto.precio]));
  // Si el carrito cambio despues de armar el pedido, ese mensaje ya no sirve.
  const vigente = url && (enviado ? !lineas.length : firma === firmaPedido);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setEnviando(true); setError("");
    try {
      clave.current ||= crypto.randomUUID();
      const r = await prepararPedido({ ...f, clave: clave.current, items: lineas.map((l) => ({ id: l.variante.id, cantidad: l.cantidad })) });
      if (r.ok) { setUrl(r.url); setFirmaPedido(firma); setEnviado(false); form.closest("dialog")?.scrollTo(0, 0); } else setError(r.error);
    } catch { setError("No pudimos preparar el pedido. Revisá tu conexión y probá de nuevo."); }
    setEnviando(false);
  }

  if (vigente) return (
    <div className="vacio">
      <h2>{enviado ? "¡Gracias!" : "Falta un paso"}</h2>
      <p>Tu pedido está armado. Abrí WhatsApp y tocá <b>enviar</b>.</p>
      <a className="boton" href={url} target="_blank" rel="noopener noreferrer" onClick={() => { vaciar(); clave.current = ""; setEnviado(true); }}>Abrir WhatsApp</a>
      <p><button type="button" className="enlace" onClick={() => { setUrl(""); if (enviado) cerrar(); }}>{enviado ? "Seguir mirando" : "Volver al carrito"}</button></p>
    </div>
  );
  if (!listo) return <p className="vacio">Cargando tu carrito...</p>;
  if (!lineas.length) return (
    <div className="vacio"><h2>Tu carrito está vacío</h2>{ajustado && <p>Lo que habías elegido ya no tiene stock.</p>}<button type="button" className="boton" onClick={cerrar}>Ver productos</button></div>
  );
  return (
    <>
      <h2 className="titulo">Tu carrito</h2>
      {ajustado && <p className="aviso">Cambió el stock y ajustamos tu carrito.</p>}
      <div className="compra">
        <div>
          <ul className="lineas">
            {lineas.map(({ producto: p, variante: v, cantidad }) => (
              <li key={v.id}>
                <img src={p.fotos[0]} alt="" width="90" height="112" />
                <div>
                  <h3><button type="button" onClick={() => abrirProducto(p.slug)}>{p.nombre}</button></h3>
                  {p.variantes.length > 1 && <p>{v.nombre}</p>}
                  <p className="precio">{pesos(p.precio * cantidad)}</p>
                  <div className="acciones">
                    <Cantidad valor={cantidad} max={v.stock} nombre={p.nombre} cambiar={(n) => poner(v.id, n)} />
                    <button type="button" className="enlace" onClick={() => poner(v.id, 0)}>Quitar</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="total"><span>Total</span><b>{pesos(total)}</b></p>
        </div>
        <form onSubmit={enviar} className="formu">
          <h3 className="subtitulo">Tus datos</h3>
          <label>Nombre<input name="nombre" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>Teléfono<input name="telefono" type="tel" autoComplete="tel" required maxLength={30} /></label>
          <fieldset className="opciones"><legend>Entrega</legend>
            {ENTREGAS.map((x) => <label key={x}><input type="radio" name="entrega" value={x} required onChange={() => setEntrega(x)} /><span>{x}</span></label>)}
          </fieldset>
          {entrega === ENTREGAS[2] && <label>Dirección<input name="direccion" autoComplete="street-address" required minLength={5} maxLength={160} /><small>El costo del envío se coordina por WhatsApp.</small></label>}
          <fieldset className="opciones"><legend>Pago</legend>
            {PAGOS.map((x) => <label key={x}><input type="radio" name="pago" value={x} required /><span>{x}</span></label>)}
          </fieldset>
          <p className="error" role="alert">{error}</p>
          <button className="boton" disabled={enviando}>{enviando ? "Preparando..." : "Pedir por WhatsApp"}</button>
        </form>
      </div>
    </>
  );
}
