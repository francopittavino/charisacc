"use client";
import { useEffect, useRef, useState } from "react";

const MAX = 4;
type T = { s: number; x: number; y: number };
const INICIO: T = { s: 1, x: 0, y: 0 };

export function Visor({ fotos, nombre }: { fotos: string[]; nombre: string }) {
  const [foto, setFoto] = useState(0);
  const [t, setT] = useState<T>(INICIO);
  const [moviendo, setMoviendo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const actual = useRef(t);
  actual.current = t;
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ x: 0, y: 0, dist: 0, base: INICIO, movio: false, varios: false });

  const poner = (n: T) => {
    const c = caja.current!;
    const s = Math.min(MAX, Math.max(1, n.s));
    const mx = ((s - 1) * c.clientWidth) / 2, my = ((s - 1) * c.clientHeight) / 2;
    const v = { s, x: Math.min(mx, Math.max(-mx, n.x)), y: Math.min(my, Math.max(-my, n.y)) };
    actual.current = v;
    setT(v);
  };
  // Acerca manteniendo quieto el punto que se toco.
  const acercar = (s: number, cx?: number, cy?: number, base = actual.current) => {
    const r = caja.current!.getBoundingClientRect();
    const px = cx === undefined ? 0 : cx - r.left - r.width / 2, py = cy === undefined ? 0 : cy - r.top - r.height / 2;
    const fin = Math.min(MAX, Math.max(1, s)), k = fin / base.s;
    poner({ s: fin, x: px - (px - base.x) * k, y: py - (py - base.y) * k });
  };
  const cambiar = (i: number) => { setFoto((i + fotos.length) % fotos.length); actual.current = INICIO; setT(INICIO); };

  useEffect(() => {
    const c = caja.current!;
    // Con la rueda solo hace zoom si se aprieta Ctrl (o pellizco del trackpad), para no trabar el desplazamiento.
    const rueda = (e: WheelEvent) => {
      if (!e.ctrlKey && actual.current.s === 1) return;
      e.preventDefault();
      acercar(actual.current.s * Math.exp(-e.deltaY / 300), e.clientX, e.clientY);
    };
    c.addEventListener("wheel", rueda, { passive: false });
    return () => c.removeEventListener("wheel", rueda);
  }, []);

  const datos = () => {
    const [a, b] = [...dedos.current.values()];
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) } : { x: a.x, y: a.y, dist: 0 };
  };
  const bajar = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const n = dedos.current.size;
    gesto.current = { ...datos(), base: actual.current, movio: n > 1, varios: n > 1 };
    setMoviendo(true);
  };
  const mover = (e: React.PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return;
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current, d = datos();
    if (Math.hypot(d.x - g.x, d.y - g.y) > 8) g.movio = true;
    if (d.dist && g.dist) acercar(g.base.s * (d.dist / g.dist), d.x, d.y, g.base);
    else if (g.base.s > 1) poner({ s: g.base.s, x: g.base.x + d.x - g.x, y: g.base.y + d.y - g.y });
  };
  const soltar = (e: React.PointerEvent, cancelado = false) => {
    if (!dedos.current.delete(e.pointerId)) return;
    const g = gesto.current;
    if (dedos.current.size) { gesto.current = { ...datos(), base: actual.current, movio: true, varios: true }; return; }
    setMoviendo(false);
    if (cancelado || g.varios) return;
    const dx = e.clientX - g.x;
    if (!g.movio) { if (actual.current.s > 1) poner(INICIO); else acercar(2.5, e.clientX, e.clientY); }
    else if (g.base.s === 1 && Math.abs(dx) > 45 && fotos.length > 1) cambiar(foto + (dx < 0 ? 1 : -1));
  };

  return (
    <div>
      <div className="visor">
        <div ref={caja} className={`lienzo${t.s > 1 ? " cerca" : ""}`} onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={(e) => soltar(e, true)}>
          <img src={fotos[foto]} alt={`${nombre}, foto ${foto + 1} de ${fotos.length}`} draggable={false}
            style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})`, transition: moviendo ? "none" : undefined }} />
        </div>
        {fotos.length > 1 && t.s === 1 && <>
          <button type="button" className="flecha izq" aria-label="Foto anterior" onClick={() => cambiar(foto - 1)}>‹</button>
          <button type="button" className="flecha der" aria-label="Foto siguiente" onClick={() => cambiar(foto + 1)}>›</button>
        </>}
        <div className="lupa">
          <button type="button" aria-label="Alejar" disabled={t.s <= 1} onClick={() => acercar(t.s - 1)}>−</button>
          <button type="button" aria-label="Acercar" disabled={t.s >= MAX} onClick={() => acercar(t.s + 1)}>+</button>
        </div>
      </div>
      {fotos.length > 1 && (
        <div className="minis">
          {fotos.map((f, i) => <button key={f} type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={i === foto} onClick={() => cambiar(i)}><img src={f} alt="" /></button>)}
        </div>
      )}
    </div>
  );
}
