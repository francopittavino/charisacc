import type { Metadata, Viewport } from "next";
import { Caveat, Life_Savers, Nunito } from "next/font/google";
import "./globals.css";

const titulo = Life_Savers({ weight: ["400", "700"], subsets: ["latin"], variable: "--f-life" });
const frase = Caveat({ subsets: ["latin"], variable: "--f-frase" });
const texto = Nunito({ subsets: ["latin"], variable: "--f-texto" });

export const metadata: Metadata = {
  title: "Charis Accesorios | Hechos en Santa Fe",
  description: "La belleza de lo natural. Accesorios hechos en Santa Fe.",
};
export const viewport: Viewport = { themeColor: "#fde8e6" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={[titulo, frase, texto].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
