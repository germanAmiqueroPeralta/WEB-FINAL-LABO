import type { AjusteInput, MovimientoInput, Producto, ResultadoEnvio } from '@farmastock/shared';

// En el celular hay que poner la IP de la PC: EXPO_PUBLIC_API_URL=http://192.168.x.x:3000
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const ESPERA_MAXIMA = 8000;

async function pedir(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ESPERA_MAXIMA);
  try {
    return await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: { 'Content-Type': 'application/json', 'X-Rol': 'operador' },
      signal: corte.signal,
    });
  } finally {
    clearTimeout(reloj);
  }
}

export async function traerCatalogo(): Promise<Producto[]> {
  const r = await pedir('/productos');
  if (!r.ok) throw new Error(`Error ${r.status}`);
  return r.json();
}

async function enviar(ruta: string, cuerpo: unknown): Promise<ResultadoEnvio> {
  let r: Response;
  try {
    r = await pedir(ruta, { method: 'POST', body: JSON.stringify(cuerpo) });
  } catch {
    return { estado: 'sin-conexion' };
  }
  if (r.ok) return { estado: 'ok' };
  if (r.status >= 500) return { estado: 'sin-conexion' }; // falla del servidor: se reintenta luego
  const detalle = await r.json().catch(() => null);
  return { estado: 'rechazado', mensaje: detalle?.mensaje ?? `Error ${r.status}` };
}

export const enviarMovimiento = (m: MovimientoInput) => enviar('/movimientos', m);
export const enviarConteo = (a: AjusteInput) => enviar('/ajustes', a);
