import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derivar = (pin: string, sal: string) =>
  new Promise<Buffer>((ok, mal) => scrypt(pin, sal, 64, (e, k) => (e ? mal(e) : ok(k))));
export async function hashear(pin: string) {
  const sal = randomBytes(16).toString("hex");
  return `${sal}:${(await derivar(pin, sal)).toString("hex")}`;
}
export async function coincide(pin: string, guardado: string) {
  const [sal, clave] = guardado.split(":");
  return timingSafeEqual(await derivar(pin, sal), Buffer.from(clave, "hex"));
}
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const azar = (n = 32) => randomBytes(n).toString("hex");
