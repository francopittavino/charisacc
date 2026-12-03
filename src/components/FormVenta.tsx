"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { registrarVenta } from "@/lib/accionesVentas";
import { PAGOS, pesos } from "@/lib/tipos";
import { useAccion } from "./Panel";

export type Opcion = { id: number; texto: string; precio: number; stock: number };
export type Inicial = { pedidoId: number; clienta: string; pago: string; notas: string; items: { id: number; cantidad: number; precio: number }[] };
type Fila = { id: number; cantidad: string; precio: string };
const numero = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);

export function FormVenta({ opciones, hoy, inicial }: { opciones: Opcion[]; hoy: string; inicial: Inicial | null }) {
  const router = useRouter();
  const { ocupado, error, correr } = useAccion();
  const [filas, setFilas] = useState<Fila[]>(inicial?.items.map((i) => ({ id: i.id, cantidad: String(i.cantidad), precio: String(i.precio) })) ?? []);
  const [descuento, setDescuento] = useState("");
  const editar = (id: number, c: Partial<Fila>) => setFilas(filas.map((f) => (f.id === id ? { ...f, ...c } : f)));
  const subtotal = filas.reduce((s, f) => s + (numero(f.cantidad) * numero(f.precio) || 0), 0);
  const libres = opciones.filter((o) => o.stock > 0 && !filas.some((f) => f.id === o.id));
  return (
    <form className="formu" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      if (await correr(() => registrarVenta({
        pedidoId: inicial?.pedidoId ?? null, fecha: f.get("fecha"), pago: f.get("pago"), clienta: f.get("clienta"), notas: f.get("notas"),
        descuento: numero(descuento || "0"), items: filas.map((x) => ({ id: x.id, cantidad: numero(x.cantidad), precio: numero(x.precio) })),
      }))) { router.push("/admin/ventas"); router.refresh(); }
    }}>
      <fieldset className="vars"><legend>Productos</legend>
        {filas.map((f) => {
          const o = opciones.find((x) => x.id === f.id);
          return (
            <div className="item" key={f.id}>
              <p><b>{o?.texto}</b> <small>Stock: {o?.stock}</small></p>
              <label>Cantidad<input inputMode="numeric" pattern="[0-9]+" required value={f.cantidad} onChange={(e) => editar(f.id, { cantidad: e.target.value })} /></label>
              <label>Precio c/u<input inputMode="numeric" pattern="[0-9]+" title="Solo números, sin puntos" required value={f.precio} onChange={(e) => editar(f.id, { precio: e.target.value })} /></label>
              <button type="button" className="enlace" onClick={() => setFilas(filas.filter((x) => x.id !== f.id))}>Quitar</button>
            </div>
          );
        })}
        <select aria-label="Agregar producto" value="" onChange={(e) => { const o = opciones.find((x) => x.id === Number(e.target.value)); if (o) setFilas([...filas, { id: o.id, cantidad: "1", precio: String(o.precio) }]); }}>
          <option value="">+ Agregar producto</option>
          {libres.map((o) => <option key={o.id} value={o.id}>{o.texto} ({pesos(o.precio)})</option>)}
        </select>
      </fieldset>
      <label>Descuento en pesos (opcional)<input inputMode="numeric" pattern="[0-9]*" title="Solo números, sin puntos" value={descuento} onChange={(e) => setDescuento(e.target.value)} /></label>
      <p className="total"><span>Total</span><b>{pesos(Math.max(0, subtotal - (numero(descuento || "0") || 0)))}</b></p>
      <label>Fecha<input type="date" name="fecha" defaultValue={hoy} max={hoy} required /></label>
      <label>Medio de pago<select name="pago" defaultValue={inicial?.pago ?? PAGOS[0]}>{PAGOS.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Clienta (opcional)<input name="clienta" maxLength={80} defaultValue={inicial?.clienta} /></label>
      <label>Notas (opcional)<textarea name="notas" rows={2} maxLength={500} defaultValue={inicial?.notas} /></label>
      <p className="error" role="alert">{error}</p>
      <button className="boton" disabled={ocupado || !filas.length}>{ocupado ? "Guardando..." : "Registrar venta"}</button>
      <button type="button" className="enlace" onClick={() => router.back()}>Cancelar</button>
    </form>
  );
}
