import { Menu } from "@/components/Menu";
import { CambiarPin, Categorias, Piedras, Salir, Tamanos } from "@/components/Panel";
import { categorias, piedras, tamanos } from "@/lib/productos";
import { exigir } from "@/lib/sesion";

export default async function Ajustes() {
  await exigir();
  return <><Menu /><main><h1>Ajustes</h1><section><h2>Categorías</h2><Categorias lista={await categorias()} /></section><section><h2>Tamaños de cuentas</h2><Tamanos lista={await tamanos()} /></section><section><h2>Piedras</h2><Piedras lista={await piedras()} /></section><section><h2>Cambiar PIN</h2><CambiarPin /></section><p><a className="enlace" href="/" target="_blank">Ver tienda</a> <Salir /></p></main></>;
}
