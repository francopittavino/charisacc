"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { borrarProducto, guardarProducto } from "@/lib/admin";
import type { ProductoAdmin } from "@/lib/tipos";
import type { Piedra } from "@/lib/piedras";
import { EditorPiedras } from "./EditorPiedras";
import { useAccion } from "./Panel";

// Achica la foto en el celular antes de subirla.
async function achicar(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal()), "image/jpeg", 0.86));
}

type V = { clave: string; id: number | null; nombre: string; stock: string; antes: number };
let cuenta = 0;
const nueva = (): V => ({ clave: `n${cuenta++}`, id: null, nombre: "", stock: "", antes: 0 });
const numero = (s: FormDataEntryValue | string | null) => (typeof s === "string" && /^\d+$/.test(s.trim()) ? Number(s) : NaN);

export function Editor({ p, categorias, tamanos, listaPiedras }: { p: ProductoAdmin | null; tamanos: string[]; listaPiedras: Piedra[]; categorias: { id: number; nombre: string }[] }) {
  const router = useRouter();
  const { ocupado, error, setError, correr } = useAccion();
  const [fotos, setFotos] = useState<string[]>(p?.fotos ?? []);
  const [piedras, setPiedras] = useState<Piedra[]>(p?.piedras ?? []);
  const [subiendo, setSubiendo] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [vs, setVs] = useState<V[]>(p ? p.variantes.map((v) => ({ clave: v.id, id: Number(v.id), nombre: v.nombre, stock: String(v.stock), antes: v.stock })) : [nueva()]);
  const editar = (clave: string, c: Partial<V>) => setVs(vs.map((v) => (v.clave === clave ? { ...v, ...c } : v)));

  async function subir(archivos: FileList | null) {
    if (!archivos) return;
    setSubiendo(true); setError("");
    const lista = [...archivos].slice(0, 8 - fotos.length);
    for (const f of lista) {
      try {
        let cuerpo: Blob;
        try { cuerpo = await achicar(f); } catch { setError("No pudimos leer esa foto. Probá con una JPG o PNG."); continue; }
        const r = await fetch("/api/admin/foto", { method: "POST", body: cuerpo });
        const j = await r.json();
        if (r.ok) setFotos((x) => [...x, j.url]); else setError(j.error);
      } catch { setError("No se pudo subir la foto. Probá de nuevo."); }
    }
    setSubiendo(false);
  }
  const volver = () => { router.push("/admin"); router.refresh(); };

  return (
    <form className="formu" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const costo = String(f.get("costo")).trim();
      if (await correr(() => guardarProducto({
        id: p?.id ?? null, nombre: f.get("nombre"), descripcion: f.get("descripcion"), categoria_id: Number(f.get("categoria")),
        precio: numero(f.get("precio")), costo: costo ? numero(costo) : null, visible: f.get("visible") === "on", fotos, piedras, tamano: f.get("tamano"), medida: f.get("medida"),
        variantes: vs.map((v) => ({ id: v.id, nombre: v.nombre, stock: numero(v.stock || "0"), antes: v.antes })),
      }))) volver();
    }}>
      <fieldset className="fotos"><legend>Fotos (la primera es la principal)</legend>
        {fotos.map((u, i) => (
          <div key={u}><img src={u} alt={`Foto ${i + 1}`} />
            <span>
              {i > 0 && <button type="button" onClick={() => setFotos([u, ...fotos.filter((x) => x !== u)])}>Principal</button>}
              <button type="button" onClick={() => setFotos(fotos.filter((x) => x !== u))}>Quitar</button>
            </span>
          </div>
        ))}
        {fotos.length < 8 && <label className="subir">{subiendo ? "Subiendo..." : "+ Agregar fotos"}<input type="file" accept="image/*" multiple disabled={subiendo} onChange={async (e) => { const el = e.currentTarget; await subir(el.files); el.value = ""; }} /></label>}
      </fieldset>
      <label>Nombre<input name="nombre" defaultValue={p?.nombre} maxLength={80} required /></label>
      <label>Descripción<textarea name="descripcion" defaultValue={p?.descripcion} rows={3} maxLength={1000} /></label>
      <label>Categoría<select name="categoria" defaultValue={p?.categoria_id}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
      <EditorPiedras lista={listaPiedras} piedras={piedras} cambiar={setPiedras} />
      <div className="dos">
        <label>Tamaño de cuencas<select name="tamano" defaultValue={p?.tamano ?? ""}><option value="">Sin indicar</option>{tamanos.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Medida (opcional)<input name="medida" placeholder="Ej.: 6 mm" maxLength={30} defaultValue={p?.medida} /></label>
      </div>
      <div className="dos">
        <label>Precio<input name="precio" inputMode="numeric" pattern="[0-9]+" title="Solo números, sin puntos" defaultValue={p?.precio} required /></label>
        <label>Costo (opcional)<input name="costo" inputMode="numeric" pattern="[0-9]*" title="Solo números, sin puntos" defaultValue={p?.costo ?? ""} /></label>
      </div>
      <fieldset className="vars"><legend>Opciones y stock</legend>
        <small>Por ejemplo: Corto, Largo, Violeta. Si hay una sola, podés dejar el nombre vacío.</small>
        {vs.map((v) => (
          <div key={v.clave}>
            <input aria-label="Nombre de la opción" placeholder="Opción" value={v.nombre} maxLength={40} onChange={(e) => editar(v.clave, { nombre: e.target.value })} />
            <input aria-label="Stock" placeholder="Stock" inputMode="numeric" pattern="[0-9]*" value={v.stock} onChange={(e) => editar(v.clave, { stock: e.target.value })} />
            {vs.length > 1 && <button type="button" className="enlace" onClick={() => setVs(vs.filter((x) => x !== v))}>Quitar</button>}
          </div>
        ))}
        <button type="button" className="enlace" onClick={() => setVs([...vs, nueva()])}>+ Agregar opción</button>
      </fieldset>
      <label className="check"><input type="checkbox" name="visible" defaultChecked={p?.visible ?? true} /> Visible en la tienda</label>
      <p className="error" role="alert">{error}</p>
      <button className="boton" disabled={ocupado || subiendo}>{ocupado ? "Guardando..." : "Guardar"}</button>
      <button type="button" className="enlace" onClick={volver}>Cancelar</button>
      {p && (borrar
        ? <div className="aviso">¿Eliminar {p.nombre}? No se puede deshacer.<br /><button type="button" className="enlace" disabled={ocupado} onClick={async () => { if (await correr(() => borrarProducto(p.id))) volver(); }}>Sí, eliminar</button><button type="button" className="enlace" onClick={() => setBorrar(false)}>No</button></div>
        : <button type="button" className="enlace rojo" onClick={() => setBorrar(true)}>Eliminar producto</button>)}
    </form>
  );
}
