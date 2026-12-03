import { Guirnalda, Mono } from "@/components/Adornos";
import { Catalogo } from "@/components/Catalogo";
import { obtenerProductos, tamanos } from "@/lib/productos";

export default async function Inicio() {
  const productos = await obtenerProductos();
  return (
    <main>
      <section className="hero rayas">
        <Guirnalda colores={["#8f72b0", "#5f3f85", "#a78fc2"]} />
        <div className="etiqueta-caja">
          <Mono className="mono" />
          <div className="etiqueta">
            <h1>Te esperan <em>cosas hermosas...</em> los accesorios de <span className="junto"><img className="logo-linea" src="/logo-trazo.png" alt="Charis" width="636" height="300" /> por ejemplo</span></h1>
            <a className="boton" href="#productos">Ver productos</a>
          </div>
        </div>
      </section>
      <section className="seccion" id="productos">
        <p className="frase">la belleza de lo natural</p>
        <h2>Nuestros accesorios</h2>
        <Catalogo productos={productos} listaTamanos={(await tamanos()).map((t) => t.nombre)} />
      </section>
      <section className="pasos-fondo">
        <div className="seccion">
          <p className="frase">así de fácil</p>
          <h2>Cómo comprar</h2>
          <ol className="pasos">
            <li><h3>Elegí</h3><p>Sumá al carrito lo que más te guste.</p></li>
            <li><h3>Escribinos</h3><p>Mandanos tu pedido, ya armado, por WhatsApp.</p></li>
            <li><h3>Recibilo</h3><p>Retiro, punto de encuentro o envío en Santa Fe.</p></li>
          </ol>
        </div>
      </section>
    </main>
  );
}
