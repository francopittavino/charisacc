"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { Producto, Variante } from "@/lib/tipos";

type Guardado = Record<string, number>;
export type Linea = { producto: Producto; variante: Variante; cantidad: number };
type Ctx = { productos: Producto[]; listo: boolean; lineas: Linea[]; unidades: number; total: number; ajustado: boolean; poner: (id: string, n: number) => void; vaciar: () => void };
const Contexto = createContext<Ctx | null>(null);
const CLAVE = "charis-carrito";

function leer(): Guardado {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    if (!x || typeof x !== "object") return {};
    return Object.fromEntries(Object.entries(x).filter(([, n]) => Number.isInteger(n) && n > 0)) as Guardado;
  } catch { return {}; }
}

export function CarritoProvider({ productos, children }: { productos: Producto[]; children: React.ReactNode }) {
  const [guardado, setGuardado] = useState<Guardado>({});
  const [listo, setListo] = useState(false);
  useEffect(() => {
    setGuardado(leer());
    setListo(true);
    const otraPestana = (e: StorageEvent) => { if (e.key === CLAVE) setGuardado(leer()); };
    window.addEventListener("storage", otraPestana);
    return () => window.removeEventListener("storage", otraPestana);
  }, []);

  const guardar = (g: Guardado) => {
    setGuardado(g);
    try { localStorage.setItem(CLAVE, JSON.stringify(g)); } catch { /* navegador sin almacenamiento */ }
  };
  const lineas: Linea[] = [];
  let ajustado = false;
  for (const [id, n] of Object.entries(guardado)) {
    const producto = productos.find((p) => p.variantes.some((v) => v.id === id));
    const variante = producto?.variantes.find((v) => v.id === id);
    const cantidad = Math.min(n, variante?.stock ?? 0);
    if (cantidad < n) ajustado = true;
    if (producto && variante && cantidad > 0) lineas.push({ producto, variante, cantidad });
  }
  const poner = (id: string, n: number) => {
    const g = { ...guardado };
    const stock = productos.flatMap((p) => p.variantes).find((v) => v.id === id)?.stock ?? 0;
    const cantidad = Math.min(n, stock);
    if (cantidad > 0) g[id] = cantidad; else delete g[id];
    guardar(g);
  };
  return (
    <Contexto.Provider value={{
      productos, listo, lineas, ajustado, poner, vaciar: () => guardar({}),
      unidades: lineas.reduce((s, l) => s + l.cantidad, 0),
      total: lineas.reduce((s, l) => s + l.cantidad * l.producto.precio, 0),
    }}>{children}</Contexto.Provider>
  );
}

export function useCarrito() {
  const c = useContext(Contexto);
  if (!c) throw new Error("Falta CarritoProvider");
  return c;
}

export function Cantidad({ valor, max, nombre, cambiar }: { valor: number; max: number; nombre: string; cambiar: (n: number) => void }) {
  return (
    <div className="cantidad" role="group" aria-label={`Cantidad de ${nombre}`}>
      <button type="button" aria-label="Quitar uno" disabled={valor <= 1} onClick={() => cambiar(valor - 1)}>−</button>
      <output>{valor}</output>
      <button type="button" aria-label="Agregar uno" disabled={valor >= max} onClick={() => cambiar(valor + 1)}>+</button>
    </div>
  );
}
