"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Compra } from "./Compra";
import { useCarrito } from "./Carrito";
import { Detalle } from "./Detalle";

type Vista = { tipo: "carrito" } | { tipo: "producto"; slug: string } | null;
type Ctx = { abrirCarrito: () => void; abrirProducto: (slug: string) => void; cerrar: () => void };
const Contexto = createContext<Ctx | null>(null);
export function useVistas() {
  const c = useContext(Contexto);
  if (!c) throw new Error("Falta VistasProvider");
  return c;
}

export function VistasProvider({ children }: { children: React.ReactNode }) {
  const { productos } = useCarrito();
  const [vista, setVista] = useState<Vista>(null);
  const enHistorial = useRef(false);
  useEffect(() => {
    const atras = () => { enHistorial.current = false; setVista(null); };
    window.addEventListener("popstate", atras);
    return () => window.removeEventListener("popstate", atras);
  }, []);
  // Una sola entrada en el historial: el boton "atras" cierra la ventana sin salir de la tienda.
  const abrir = (v: Vista) => {
    if (!enHistorial.current) { window.history.pushState(null, "", window.location.href); enHistorial.current = true; }
    setVista(v);
  };
  const cerrar = () => { if (enHistorial.current) window.history.back(); else setVista(null); };
  const p = vista?.tipo === "producto" ? productos.find((x) => x.slug === vista.slug) : undefined;
  return (
    <Contexto.Provider value={{ abrirCarrito: () => abrir({ tipo: "carrito" }), abrirProducto: (slug) => abrir({ tipo: "producto", slug }), cerrar }}>
      {children}
      <Dialogo clase="ventana" nombre={p?.nombre ?? "Producto"} abierto={!!p} cerrar={cerrar}>{p && <Detalle key={p.slug} p={p} enVentana />}</Dialogo>
      <Dialogo clase="lateral" nombre="Carrito" abierto={vista?.tipo === "carrito"} cerrar={cerrar}><Compra /></Dialogo>
    </Contexto.Provider>
  );
}

function Dialogo({ clase, nombre, abierto, cerrar, children }: { clase: string; nombre: string; abierto: boolean; cerrar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (abierto && !d.open) { d.showModal(); d.scrollTop = 0; }
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog ref={ref} className={clase} aria-label={nombre}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); cerrar(); } }}
      onClose={() => { if (abierto) cerrar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="dentro">
        <div className="barra"><button type="button" className="cerrar" aria-label="Cerrar" onClick={cerrar}>✕</button></div>
        {children}
      </div>
    </dialog>
  );
}
