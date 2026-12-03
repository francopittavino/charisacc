export function Logo() {
  return (
    <span className="logo" role="img" aria-label="Charis Accesorios">
      <img src="/logo-trazo.png" alt="" width="636" height="300" />
      <small aria-hidden="true">ACCESORIOS</small>
    </span>
  );
}

export function Mono({ className = "" }: { className?: string }) {
  const d = "M60 34C46 10 18 4 12 14c-6 11 16 26 48 20ZM60 34c14-24 42-30 48-20 6 11-16 26-48 20ZM57 36c-4 18-14 30-24 38l12 1 5 9c7-14 11-30 12-47M62 36c3 18 11 31 20 39l-11 1-6 8c-5-14-7-29-7-46M22 18c12 2 25 8 34 14M98 18c-12 2-25 8-34 14";
  return (
    <svg className={className} viewBox="0 0 120 92" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#fff" strokeWidth="13" fill="#fff" />
      <path d={d} stroke="currentColor" strokeWidth="3" />
      <circle cx="60" cy="34" r="5" fill="currentColor" />
    </svg>
  );
}

function Cuentas({ colores, a, y, alto, n, r }: { colores: string[]; a: number; y: number; alto: number; n: number; r: number }) {
  return Array.from({ length: n }, (_, i) => {
    const t = -1 + (2 * i) / (n - 1);
    const cx = (150 + a * Math.sin((t * Math.PI) / 2)).toFixed(1);
    const cy = (y + alto * Math.cos((t * Math.PI) / 2)).toFixed(1);
    const radio = i % 4 === 1 ? r * 0.72 : r;
    return (
      <g key={i}>
        <circle cx={cx} cy={cy} r={radio} fill={colores[i % colores.length]} stroke="#4a3b35" strokeOpacity=".28" strokeWidth=".8" />
        <circle cx={Number(cx) - r * 0.3} cy={Number(cy) - r * 0.32} r={r * 0.24} fill="#fff" opacity=".65" />
      </g>
    );
  });
}

export function Guirnalda({ colores }: { colores: string[] }) {
  return (
    <svg className="guirnalda" viewBox="0 0 300 150" aria-hidden="true">
      <Cuentas colores={colores} a={140} y={-6} alto={88} n={33} r={8} />
      <Cuentas colores={colores} a={124} y={-10} alto={136} n={35} r={9} />
    </svg>
  );
}
