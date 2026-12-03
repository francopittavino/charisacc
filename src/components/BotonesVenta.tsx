"use client";
import { anularVenta, descartarPedido } from "@/lib/accionesVentas";
import { Confirmar } from "./Panel";
export const Anular = ({ id }: { id: number }) => <Confirmar texto="Anular" si="Sí, anular" pregunta="¿Anular esta venta? Se borra del historial y vuelve el stock. No se puede deshacer." accion={() => anularVenta(id)} />;
export const Descartar = ({ id }: { id: number }) => <Confirmar texto="Descartar" si="Sí, descartar" pregunta="¿Descartar este pedido? No se puede deshacer." accion={() => descartarPedido(id)} />;
