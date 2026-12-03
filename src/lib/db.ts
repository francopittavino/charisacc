import "server-only";
import { hashear } from "./cripto";
import { PIEDRAS, TAMANOS } from "./piedras";

type Fila = Record<string, any>;
export type Consulta = <T = Fila>(sql: string, params?: unknown[]) => Promise<T[]>;
type Base = { q: Consulta; tx: <T>(f: (q: Consulta) => Promise<T>) => Promise<T> };

async function conectar(): Promise<Base> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    return {
      q: async (s, p) => (await pool.query(s, p as any[])).rows as any,
      tx: async (f) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const r = await f(async (s, p) => (await c.query(s, p as any[])).rows as any);
          await c.query("commit");
          return r;
        } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
      },
    };
  }
  if (process.env.VERCEL) throw new Error("Falta conectar la base de datos: DATABASE_URL");
  // Solo para probar en la computadora.
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(".datos", { recursive: true });
  const db = await PGlite.create(".datos/base");
  return {
    q: async (s, p) => (await db.query(s, p as any[])).rows as any,
    tx: (f) => db.transaction((t) => f(async (s, p) => (await t.query(s, p as any[])).rows as any)) as any,
  };
}

const TABLAS = [
  `create table if not exists config (clave text primary key, valor text not null)`,
  `create table if not exists categorias (id serial primary key, nombre text not null unique)`,
  `create table if not exists productos (id serial primary key, slug text not null unique, nombre text not null,
    descripcion text not null default '', categoria_id int not null references categorias(id),
    precio int not null check (precio >= 0), costo int check (costo >= 0), visible boolean not null default true,
    fotos jsonb not null default '[]', creado timestamptz not null default now())`,
  `alter table productos add column if not exists piedras jsonb not null default '[]'`,
  `alter table productos add column if not exists tamano text not null default ''`,
  `alter table productos add column if not exists medida text not null default ''`,
  `create table if not exists tamanos (id serial primary key, nombre text not null unique)`,
  `create table if not exists piedras (id serial primary key, nombre text not null unique, significado text not null default '')`,
  `create table if not exists variantes (id serial primary key, producto_id int not null references productos(id) on delete cascade,
    nombre text not null, stock int not null check (stock >= 0), orden int not null default 0)`,
  `create table if not exists sesiones (token text primary key, vence timestamptz not null)`,
  `create table if not exists pedidos (id serial primary key, clave text not null unique, origen text not null, nombre text not null, telefono text not null,
    entrega text not null, direccion text not null default '', pago text not null, items jsonb not null, total int not null, creado timestamptz not null default now())`,
  `create table if not exists ventas (id serial primary key, fecha date not null, pago text not null, clienta text not null default '',
    notas text not null default '', descuento int not null default 0, total int not null check (total >= 0), creado timestamptz not null default now())`,
  `create table if not exists venta_items (id serial primary key, venta_id int not null references ventas(id) on delete cascade,
    variante_id int references variantes(id) on delete set null, producto text not null, opcion text not null,
    cantidad int not null check (cantidad > 0), precio int not null, costo int)`,
  `create index if not exists ventas_fecha on ventas (fecha)`,
  `create table if not exists intentos (id serial primary key, origen text not null, cuando timestamptz not null default now())`,
];

const EJEMPLOS: [string, string, number, string, [string, number][]][] = [
  ["amatista", "Collar amatista", 18500, "Cuentas en tonos violetas y lilas.", [["Corto", 3], ["Largo", 2]]],
  ["rosita", "Collar rosita", 16900, "Cuentas en distintos tonos de rosa.", [["Único", 4]]],
  ["perlitas", "Collar perlitas", 17500, "Cuentas claras, para usar todos los días.", [["Corto", 2], ["Largo", 0]]],
  ["oliva", "Collar oliva", 15900, "Cuentas en verdes suaves.", [["Único", 0]]],
  ["cielo", "Collar cielo", 16500, "Cuentas celestes, livianas y frescas.", [["Único", 1]]],
  ["cafe", "Collar café", 15500, "Cuentas en marrones cálidos.", [["Único", 5]]],
];

const EJEMPLO_PIEDRAS: [string, string, string, string][] = [
  ["amatista", "Amatista", "Chicas", "4 mm"], ["rosita", "Cuarzo rosa", "Medianas", "6 mm"], ["perlitas", "Perla", "Chicas", "4 mm"],
  ["oliva", "Aventurina verde", "Grandes", "10 mm"], ["cielo", "Aguamarina", "Medianas", "6 mm"], ["cafe", "Ojo de tigre", "Combinadas", "de 4 a 8 mm"],
];

async function preparar(): Promise<Base> {
  const base = await conectar();
  await base.tx(async (q) => {
    await q("select pg_advisory_xact_lock(724191)"); // evita que dos servidores preparen la base a la vez
    for (const t of TABLAS) await q(t);
    const nueva = !(await q("select 1 from config where clave = 'pin'")).length;
    if (nueva) {
    await q("insert into config values ('pin', $1), ('pin_inicial', 'si')", [await hashear("1234")]);
    const [cat] = await q("insert into categorias (nombre) values ('Collares') returning id");
    for (const [clave, nombre, precio, desc, vars] of EJEMPLOS) {
      const [p] = await q(
        "insert into productos (slug, nombre, descripcion, categoria_id, precio, fotos) values ($1,$2,$3,$4,$5,$6::jsonb) returning id",
        [`collar-${clave}`, nombre, desc, cat.id, precio, JSON.stringify([`/ejemplos/${clave}-1.svg`, `/ejemplos/${clave}-2.svg`])]);
      for (const [i, [n, s]] of vars.entries())
        await q("insert into variantes (producto_id, nombre, stock, orden) values ($1,$2,$3,$4)", [p.id, n, s, i]);
    }
    }
    if (!(await q("select 1 from config where clave = 'listas'")).length) {
      for (const t of TAMANOS) await q("insert into tamanos (nombre) values ($1) on conflict do nothing", [t]);
      for (const p of PIEDRAS) await q("insert into piedras (nombre, significado) values ($1, $2) on conflict do nothing", [p.nombre, p.significado]);
      await q("insert into config values ('listas', 'si')");
    }
    // Una sola vez: completa los productos de ejemplo, sin pisar lo que ya se haya cargado.
    if (!(await q("select 1 from config where clave = 'ejemplo_piedras'")).length) {
      for (const [clave, piedra, tamano, medida] of EJEMPLO_PIEDRAS)
        await q("update productos set piedras=$1::jsonb, tamano=$2, medida=$3 where slug=$4 and piedras='[]'::jsonb and tamano=''",
          [JSON.stringify(PIEDRAS.filter((x) => x.nombre === piedra)), tamano, medida, `collar-${clave}`]);
      await q("insert into config values ('ejemplo_piedras', 'si')");
    }
  });
  return base;
}

const g = globalThis as unknown as { charisBase?: Promise<Base> };
const base = () => (g.charisBase ??= preparar().catch((e) => { g.charisBase = undefined; throw e; }));
export const q: Consulta = async (s, p) => (await base()).q(s, p);
export const tx = async <T>(f: (q: Consulta) => Promise<T>): Promise<T> => (await base()).tx(f);
