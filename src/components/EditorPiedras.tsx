"use client";
import type { Piedra } from "@/lib/piedras";

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function EditorPiedras({ lista, piedras, cambiar }: { lista: Piedra[]; piedras: Piedra[]; cambiar: (p: Piedra[]) => void }) {
  const editar = (i: number, c: Partial<Piedra>) => cambiar(piedras.map((p, k) => (k === i ? { ...p, ...c } : p)));
  const nombre = (i: number, n: string) => {
    const s = lista.find((p) => igual(p.nombre, n));
    const actual = piedras[i].significado;
    // Completa la sugerencia sin pisar un texto propio.
    const sugerido = !actual || lista.some((p) => p.significado === actual);
    editar(i, s && sugerido ? { nombre: n, significado: s.significado } : { nombre: n });
  };
  return (
    <fieldset className="vars piedras-ed"><legend>Piedras (opcional)</legend>
      <small>Elegí una de la lista para completar el significado, o escribí la tuya. Todo se puede cambiar.</small>
      <datalist id="lista-piedras">{lista.map((p) => <option key={p.nombre} value={p.nombre} />)}</datalist>
      {piedras.map((p, i) => (
        <div key={i}>
          <input list="lista-piedras" aria-label="Nombre de la piedra" placeholder="Piedra" maxLength={40} value={p.nombre} onChange={(e) => nombre(i, e.target.value)} />
          <button type="button" className="enlace" onClick={() => cambiar(piedras.filter((_, k) => k !== i))}>Quitar</button>
          <textarea aria-label="Significado" placeholder="Significado" rows={2} maxLength={300} value={p.significado} onChange={(e) => editar(i, { significado: e.target.value })} />
        </div>
      ))}
      {piedras.length < 10 && <button type="button" className="enlace" onClick={() => cambiar([...piedras, { nombre: "", significado: "" }])}>+ Agregar piedra</button>}
    </fieldset>
  );
}
