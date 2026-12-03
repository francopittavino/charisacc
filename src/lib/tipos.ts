import type { Piedra } from "./piedras";
export type Variante = { id: string; nombre: string; stock: number };
export type Producto = {
  slug: string; nombre: string; categoria: string; descripcion: string;
  precio: number; fotos: string[]; piedras: Piedra[]; tamano: string; medida: string; variantes: Variante[];
};
export const ENTREGAS = ["Retiro", "Punto de encuentro", "Envío en Santa Fe"] as const;
export const PAGOS = ["Efectivo", "Transferencia", "Mercado Pago"] as const;
export const pesos = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
export const hayStock = (p: Producto) => p.variantes.some((v) => v.stock > 0);
export type ProductoAdmin = Producto & { id: number; costo: number | null; visible: boolean; categoria_id: number };
