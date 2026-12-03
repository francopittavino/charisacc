import { notFound } from "next/navigation";
import { Editor } from "@/components/Editor";
import { Menu } from "@/components/Menu";
import { categorias, piedras, productosAdmin, tamanos } from "@/lib/productos";
import { exigir } from "@/lib/sesion";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  await exigir();
  const { id } = await params;
  const p = id === "nuevo" ? null : (await productosAdmin()).find((x) => String(x.id) === id);
  if (p === undefined) notFound();
  return <><Menu /><main><h1>{p ? "Editar producto" : "Nuevo producto"}</h1><Editor p={p} categorias={await categorias()} tamanos={(await tamanos()).map((t) => t.nombre)} listaPiedras={await piedras()} /></main></>;
}
