"use client";
import Link from "next/link";
import { useCarrito } from "./Carrito";
import { useVistas } from "./Vistas";
import { Logo } from "./Adornos";

export function Cabecera() {
  const { unidades } = useCarrito();
  const { abrirCarrito } = useVistas();
  return (
    <header className="cabecera">
      <Link href="/" aria-label="Charis Accesorios, inicio"><Logo /></Link>
      <button type="button" className="bolsa" aria-haspopup="dialog" onClick={abrirCarrito} aria-label={`Carrito, ${unidades} ${unidades === 1 ? "unidad" : "unidades"}`}>
        <svg viewBox="0 0 24 24" width="27" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8ZM8.5 10V7a3.5 3.5 0 0 1 7 0v3" /></svg>
        {unidades > 0 && <span key={unidades}>{unidades}</span>}
      </button>
    </header>
  );
}
