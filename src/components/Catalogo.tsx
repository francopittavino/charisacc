"use client";
import Link from "next/link";
import { useState } from "react";
import { useVistas } from "./Vistas";
import { hayStock, pesos, type Producto } from "@/lib/tipos";

const normal = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function Catalogo({ productos, listaTamanos }: { productos: Producto[]; listaTamanos: string[] }) {
  const { abrirProducto } = useVistas();
  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState("");
  const [tam, setTam] = useState("");
  const tamanos = listaTamanos.filter((t) => productos.some((p) => p.tamano === t));
  const categorias = [...new Set(productos.map((p) => p.categoria))];
  const ver = productos.filter((p) => (!cat || p.categoria === cat) && (!tam || p.tamano === tam) && normal([p.nombre, p.descripcion, ...p.piedras.flatMap((x) => [x.nombre, x.significado])].join(" ")).includes(normal(busca.trim())));
  // Los agotados van al final; el resto mantiene su orden.
  ver.sort((a, b) => Number(hayStock(b)) - Number(hayStock(a)));
  return (
    <>
      <div className="filtros">
        <input type="search" placeholder="Buscar por nombre o piedra" aria-label="Buscar productos" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="chips" role="group" aria-label="Categorías">
          {["", ...categorias].map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c || "Todo"}</button>)}
        </div>
      </div>
      {tamanos.length > 1 && (
        <label className="por-tamano">Tamaño de cuentas
          <select value={tam} onChange={(e) => setTam(e.target.value)}><option value="">Todos</option>{tamanos.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
      )}
      {ver.length === 0 && <p className="vacio" role="status">No encontramos productos con esa búsqueda.</p>}
      <ul className="grilla">
        {ver.map((p) => (
          <li key={p.slug}>
            <Link prefetch={false} href={`/producto/${p.slug}`} onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // permite abrir en otra pestana
              e.preventDefault(); abrirProducto(p.slug);
            }} className={`producto${hayStock(p) ? "" : " agotado"}`}>
              <div className="foto">
                <img src={p.fotos[0]} alt={p.nombre} width="900" height="1125" loading="lazy" />
                {!hayStock(p) && <span className="sello">Sin stock</span>}
              </div>
              <h3>{p.nombre}</h3>
              <p className="precio">{pesos(p.precio)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
