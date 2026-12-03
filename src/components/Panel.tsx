"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { borrarCategoria, borrarPiedra, borrarTamano, cambiarPin, cambiarVisible, entrar, guardarCategoria, guardarPiedra, guardarTamano, salir } from "@/lib/admin";

type R = { ok: boolean; error?: string };
export function useAccion() {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const correr = async (f: () => Promise<R>) => {
    setOcupado(true); setError("");
    let bien = false;
    try { const r = await f(); bien = r.ok; if (!r.ok) setError(r.error ?? "No se pudo guardar."); else router.refresh(); }
    catch { setError("No hay conexión. Probá de nuevo."); }
    setOcupado(false);
    return bien;
  };
  return { ocupado, error, setError, correr };
}

export function MenuPanel({ pendientes }: { pendientes: number }) {
  const ruta = usePathname();
  const activo = (r: string) => (r === "/admin" ? ruta === r || ruta.startsWith("/admin/producto") : ruta.startsWith(r));
  return (
    <nav className="menu">
      {[["/admin", "Productos"], ["/admin/pedidos", "Pedidos"], ["/admin/ventas", "Ventas"], ["/admin/ajustes", "Ajustes"]].map(([r, t]) =>
        <Link key={r} href={r} aria-current={activo(r) ? "page" : undefined}>{t}{r === "/admin/pedidos" && pendientes > 0 && <span className="cuenta">{pendientes}</span>}</Link>)}
    </nav>
  );
}

export function Salir() {
  const router = useRouter();
  return <button type="button" className="enlace" onClick={async () => { await salir(); router.push("/admin"); router.refresh(); }}>Salir</button>;
}

const pin = { type: "password", inputMode: "numeric", pattern: "[0-9]*", maxLength: 12, required: true } as const;

export function Entrar() {
  const { ocupado, error, correr } = useAccion();
  return (
    <form className="formu" onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get("pin"); correr(() => entrar(v)); }}>
      <label>PIN<input name="pin" {...pin} autoComplete="current-password" autoFocus /></label>
      <p className="error" role="alert">{error}</p>
      <button className="boton" disabled={ocupado}>Entrar</button>
    </form>
  );
}

export function CambiarPin() {
  const { ocupado, error, setError, correr } = useAccion();
  const [hecho, setHecho] = useState(false);
  return (
    <form className="formu" onSubmit={async (e) => {
      e.preventDefault(); setHecho(false);
      const form = e.currentTarget, f = new FormData(form);
      if (f.get("nuevo") !== f.get("repetir")) return setError("Los PIN nuevos no coinciden.");
      if (await correr(() => cambiarPin(f.get("actual"), f.get("nuevo")))) { form.reset(); setHecho(true); }
    }}>
      <label>PIN actual<input name="actual" {...pin} autoComplete="current-password" /></label>
      <label>PIN nuevo<input name="nuevo" {...pin} autoComplete="new-password" minLength={6} /><small>Entre 6 y 12 números. Anotalo: no hay forma de recuperarlo desde el panel.</small></label>
      <label>Repetí el PIN nuevo<input name="repetir" {...pin} autoComplete="new-password" minLength={6} /></label>
      <p className="error" role="alert">{error}</p>
      {hecho && <p role="status">PIN cambiado.</p>}
      <button className="boton" disabled={ocupado}>Cambiar PIN</button>
    </form>
  );
}

export function Visible({ id, visible, nombre }: { id: number; visible: boolean; nombre: string }) {
  const { ocupado, correr } = useAccion();
  return <button type="button" className="enlace" disabled={ocupado} aria-label={`${visible ? "Ocultar" : "Mostrar"} ${nombre}`} onClick={() => correr(() => cambiarVisible(id, !visible))}>{visible ? "Ocultar" : "Mostrar"}</button>;
}

type Item = { id: number; nombre: string; usos: number };
function Lista({ lista, nuevo, guardar, borrar }: { lista: Item[]; nuevo: string; guardar: (id: number | null, n: unknown) => Promise<R>; borrar: (id: number) => Promise<R> }) {
  const { ocupado, error, correr } = useAccion();
  return (
    <div className="cats">
      {lista.map((c) => (
        <form key={c.id} onSubmit={(e) => { e.preventDefault(); const n = new FormData(e.currentTarget).get("n"); correr(() => guardar(c.id, n)); }}>
          <input name="n" defaultValue={c.nombre} maxLength={40} required aria-label="Nombre" />
          <button className="enlace" disabled={ocupado}>Guardar</button>
          {c.usos === 0 && <button type="button" className="enlace" disabled={ocupado} onClick={() => correr(() => borrar(c.id))}>Eliminar</button>}
        </form>
      ))}
      <form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget, n = new FormData(form).get("n"); if (await correr(() => guardar(null, n))) form.reset(); }}>
        <input name="n" placeholder={nuevo} maxLength={40} required aria-label={nuevo} />
        <button className="enlace" disabled={ocupado}>Agregar</button>
      </form>
      <p className="error" role="alert">{error}</p>
    </div>
  );
}
export const Categorias = ({ lista }: { lista: Item[] }) => <Lista lista={lista} nuevo="Nueva categoría" guardar={guardarCategoria} borrar={borrarCategoria} />;
export const Tamanos = ({ lista }: { lista: Item[] }) => <Lista lista={lista} nuevo="Nuevo tamaño" guardar={guardarTamano} borrar={borrarTamano} />;

function FormPiedra({ p }: { p: { id: number; nombre: string; significado: string } | null }) {
  const { ocupado, error, correr } = useAccion();
  const [hecho, setHecho] = useState(false);
  return (
    <form className="piedra" onSubmit={async (e) => {
      e.preventDefault(); setHecho(false);
      const form = e.currentTarget, f = new FormData(form);
      if (await correr(() => guardarPiedra(p?.id ?? null, f.get("n"), f.get("s")))) { setHecho(true); if (!p) form.reset(); }
    }}>
      <input name="n" defaultValue={p?.nombre} placeholder="Nombre de la piedra" aria-label="Nombre de la piedra" maxLength={40} required />
      <textarea name="s" defaultValue={p?.significado} placeholder="Significado" aria-label="Significado" rows={3} maxLength={300} />
      <p className="error" role="alert">{error}</p>
      {hecho && <p role="status">Guardado.</p>}
      <div className="acciones">
        <button className="enlace" disabled={ocupado}>{p ? "Guardar" : "Agregar"}</button>
        {p && <Confirmar texto="Eliminar" si="Sí, eliminar" pregunta="¿Eliminar de la lista? Los productos que la usan no cambian." accion={() => borrarPiedra(p.id)} />}
      </div>
    </form>
  );
}
export function Piedras({ lista }: { lista: { id: number; nombre: string; significado: string }[] }) {
  return (
    <div className="lista-piedras">
      {lista.map((p) => <details key={p.id}><summary>{p.nombre}</summary><FormPiedra p={p} /></details>)}
      <details><summary>+ Nueva piedra</summary><FormPiedra p={null} /></details>
    </div>
  );
}

export function Confirmar({ texto, pregunta, si, accion }: { texto: string; pregunta: string; si: string; accion: () => Promise<R> }) {
  const [abierto, setAbierto] = useState(false);
  const { ocupado, error, correr } = useAccion();
  if (!abierto) return <button type="button" className="enlace rojo" onClick={() => setAbierto(true)}>{texto}</button>;
  return (
    <div className="aviso">{pregunta}<br />
      <button type="button" className="enlace" disabled={ocupado} onClick={() => correr(accion)}>{si}</button>
      <button type="button" className="enlace" onClick={() => setAbierto(false)}>No</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
