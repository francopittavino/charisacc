import "server-only";
import { q } from "./db";
import type { Producto, ProductoAdmin } from "./tipos";

const SQL = `select p.id, p.slug, p.nombre, p.descripcion, p.precio, p.costo, p.visible, p.fotos, p.piedras, p.tamano, p.medida, p.categoria_id, c.nombre as categoria,
  (select coalesce(json_agg(json_build_object('id', v.id::text, 'nombre', v.nombre, 'stock', v.stock) order by v.orden, v.id), '[]'::json)
   from variantes v where v.producto_id = p.id) as variantes
  from productos p join categorias c on c.id = p.categoria_id`;

export const productosAdmin = () => q<ProductoAdmin>(`${SQL} order by p.id desc`);
export const categorias = () => q<{ id: number; nombre: string; usos: number }>(
  "select c.id, c.nombre, (select count(*)::int from productos p where p.categoria_id = c.id) as usos from categorias c order by c.nombre");

// Publico: solo visibles y sin el costo.
export async function obtenerProductos(): Promise<Producto[]> {
  const filas = await q<ProductoAdmin>(`${SQL} where p.visible order by p.id`);
  return filas.map(({ slug, nombre, categoria, descripcion, precio, fotos, piedras, tamano, medida, variantes }) =>
    ({ slug, nombre, categoria, descripcion, precio, fotos, piedras, tamano, medida, variantes }));
}

export const tamanos = () => q<{ id: number; nombre: string; usos: number }>(
  "select t.id, t.nombre, (select count(*)::int from productos p where p.tamano = t.nombre) as usos from tamanos t order by t.id");
export const piedras = () => q<{ id: number; nombre: string; significado: string }>("select id, nombre, significado from piedras order by nombre");
