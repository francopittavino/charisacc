import { Logo } from "@/components/Adornos";
import { Cabecera } from "@/components/Cabecera";
import { CarritoProvider } from "@/components/Carrito";
import { VistasProvider } from "@/components/Vistas";
import { obtenerProductos } from "@/lib/productos";

export const dynamic = "force-dynamic";

export default async function Tienda({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CarritoProvider productos={await obtenerProductos()}>
        <VistasProvider>
          <Cabecera />
          {children}
        </VistasProvider>
      </CarritoProvider>
      <footer className="pie rayas">
        <div className="etiqueta">
          <Logo />
          <p className="frase">accesorios hechos en Santa Fe</p>
          <a href="https://www.instagram.com/charisacc.sf" target="_blank" rel="noopener noreferrer">@charisacc.sf</a>
        </div>
      </footer>
    </>
  );
}
