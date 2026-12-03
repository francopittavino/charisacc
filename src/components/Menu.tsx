import { cuantosPedidos } from "@/lib/ventas";
import { MenuPanel } from "./Panel";
export async function Menu() { return <MenuPanel pendientes={await cuantosPedidos()} />; }
