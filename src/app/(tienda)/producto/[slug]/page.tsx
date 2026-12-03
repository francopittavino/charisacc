import Link from "next/link";
import { notFound } from "next/navigation";
import { Detalle } from "@/components/Detalle";
import { obtenerProductos } from "@/lib/productos";

type Props = { params: Promise<{ slug: string }> };
const buscar = async ({ params }: Props) => {
  const { slug } = await params;
  return (await obtenerProductos()).find((p) => p.slug === slug);
};
export async function generateMetadata(props: Props) {
  const p = await buscar(props);
  return { title: p ? `${p.nombre} | Charis Accesorios` : "Charis Accesorios", description: p?.descripcion };
}
export default async function Pagina(props: Props) {
  const p = await buscar(props);
  if (!p) notFound();
  return <main className="seccion corta"><Link className="volver" href="/#productos">← Volver</Link><Detalle p={p} /></main>;
}
