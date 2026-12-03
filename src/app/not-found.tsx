import Link from "next/link";
export default function NoEncontrada() {
  return <main className="seccion vacio"><h1>No encontramos esta página</h1><Link className="boton" href="/">Volver a la tienda</Link></main>;
}
