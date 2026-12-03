"use client";
import Link from "next/link";
import { useState } from "react";
import { hayStock, pesos, type Producto } from "@/lib/tipos";
import { Cantidad, useCarrito } from "./Carrito";

export function Detalle({ p }: { p: Producto }) {
  const { listo, lineas, poner } = useCarrito();
  const [foto, setFoto] = useState(0);
  const [id, setId] = useState((p.variantes.find((v) => v.stock > 0) ?? p.variantes[0]).id);
  const [n, setN] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const v = p.variantes.find((x) => x.id === id)!;
  const yaHay = lineas.find((l) => l.variante.id === id)?.cantidad ?? 0;
  const libres = v.stock - yaHay;
  const cant = Math.max(1, Math.min(n, libres));
  return (
    <div className="detalle">
      <div>
        <div className="foto grande"><img src={p.fotos[foto]} alt={`${p.nombre}, foto ${foto + 1}`} width="900" height="1125" /></div>
        {p.fotos.length > 1 && (
          <div className="minis">
            {p.fotos.map((f, i) => <button key={f} type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={i === foto} onClick={() => setFoto(i)}><img src={f} alt="" /></button>)}
          </div>
        )}
      </div>
      <div className="info">
        <p className="frase">{p.categoria}</p>
        <h1>{p.nombre}</h1>
        <p className="precio">{pesos(p.precio)}</p>
        {p.descripcion && <p>{p.descripcion}</p>}
        {(p.tamano || p.medida) && <p className="cuentas"><b>Cuentas:</b> {[p.tamano.toLowerCase(), p.medida].filter(Boolean).join(", ")}</p>}
        {p.variantes.length > 1 && (
          <fieldset className="opciones">
            <legend>Elegí una opción</legend>
            {p.variantes.map((x) => (
              <label key={x.id}>
                <input type="radio" name="variante" checked={x.id === id} disabled={x.stock === 0} onChange={() => { setId(x.id); setN(1); setAgregado(false); }} />
                <span>{x.nombre}{x.stock === 0 && " (sin stock)"}</span>
              </label>
            ))}
          </fieldset>
        )}
        {!hayStock(p) ? <p className="aviso">Sin stock</p> : libres > 0 ? (
          <div className="agregar">
            <Cantidad valor={cant} max={libres} nombre={p.nombre} cambiar={setN} />
            <button className="boton" disabled={!listo} onClick={() => { poner(id, yaHay + cant); setN(1); setAgregado(true); }}>Agregar al carrito</button>
          </div>
        ) : <p className="aviso">Ya tenés en el carrito todas las unidades disponibles.</p>}
        <p className="agregado" role="status">{agregado && <>¡Listo, ya está en tu carrito! <Link href="/carrito">Ver carrito</Link></>}</p>
        {p.piedras.length > 0 && (
          <section className="piedras">
            <h2>{p.piedras.length > 1 ? "Sus piedras" : "Su piedra"}</h2>
            <dl>{p.piedras.map((x) => <div key={x.nombre}><dt>{x.nombre}</dt>{x.significado && <dd>{x.significado}</dd>}</div>)}</dl>
            <small>Significados según la tradición popular.</small>
          </section>
        )}
      </div>
    </div>
  );
}
