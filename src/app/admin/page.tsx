import Link from "next/link";
import { Logo } from "@/components/Adornos";
import { Menu } from "@/components/Menu";
import { CambiarPin, Entrar, Visible } from "@/components/Panel";
import { productosAdmin } from "@/lib/productos";
import { haySesion, pinInicial } from "@/lib/sesion";
import { pesos } from "@/lib/tipos";

export default async function Panel() {
  if (!(await haySesion())) return <main className="acceso"><Logo /><Entrar /></main>;
  if (await pinInicial()) return <main className="acceso"><Logo /><h1>Elegí tu PIN</h1><p>Por seguridad, cambiá el PIN inicial antes de empezar.</p><CambiarPin /></main>;
  const productos = await productosAdmin();
  return (
    <>
      <Menu />
      <main>
        <div className="fila"><h1>Productos</h1><Link className="boton" href="/admin/producto/nuevo">+ Nuevo</Link></div>
        {!productos.length && <p>Todavía no hay productos.</p>}
        <ul className="lista">
          {productos.map((p) => {
            const stock = p.variantes.reduce((s, v) => s + v.stock, 0);
            return (
              <li key={p.id} className={p.visible ? "" : "oculto"}>
                <Link href={`/admin/producto/${p.id}`}>
                  <img src={p.fotos[0]} alt="" />
                  <span><b>{p.nombre}</b><span>{pesos(p.precio)}</span><span className={stock ? "" : "sin"}>{stock ? `Stock: ${stock}` : "Sin stock"}</span></span>
                </Link>
                <Visible id={p.id} visible={p.visible} nombre={p.nombre} />
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
