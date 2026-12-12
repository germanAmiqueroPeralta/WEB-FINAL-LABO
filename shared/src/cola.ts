import type { MovimientoInput } from './movimiento';

export type ResultadoEnvio =
  | { estado: 'ok' }
  | { estado: 'rechazado'; mensaje: string }
  | { estado: 'sin-conexion' };

export interface Rechazo {
  movimiento: MovimientoInput;
  mensaje: string;
}

export interface ResultadoSync {
  enviados: MovimientoInput[];
  rechazados: Rechazo[];
  pendientes: MovimientoInput[];
}

/**
 * Vacía la cola en orden cronológico, de a uno. No se usa Promise.all porque el
 * orden de llegada al servidor dejaría de estar garantizado.
 *  - Rechazado por la API (409, 422...): sale de la cola y se avisa al operador.
 *  - Sin conexión: se corta ahí y lo que falta queda pendiente en el mismo orden.
 */
export async function sincronizarCola(
  cola: MovimientoInput[],
  enviar: (m: MovimientoInput) => Promise<ResultadoEnvio>,
): Promise<ResultadoSync> {
  const orden = [...cola].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const enviados: MovimientoInput[] = [];
  const rechazados: Rechazo[] = [];

  for (let i = 0; i < orden.length; i++) {
    const r = await enviar(orden[i]);
    if (r.estado === 'sin-conexion') {
      return { enviados, rechazados, pendientes: orden.slice(i) };
    }
    if (r.estado === 'ok') enviados.push(orden[i]);
    else rechazados.push({ movimiento: orden[i], mensaje: r.mensaje });
  }
  return { enviados, rechazados, pendientes: [] };
}
