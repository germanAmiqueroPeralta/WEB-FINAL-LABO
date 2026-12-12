import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

export type Resultado<T> = { ok: true; data: T } | { ok: false; mensaje: string };

export function mensajeDeError(e: HttpErrorResponse): string {
  if (e.error?.mensaje) return e.error.mensaje; // rechazo de una regla de negocio
  if (e.status === 0) return 'No hay conexión con el servidor';
  if (e.status === 404) return 'El recurso solicitado no existe';
  return `El servidor no pudo completar la operación (error ${e.status})`;
}

/** Convierte el error HTTP en un valor, así quien se suscribe no pierde el flujo. */
export const aResultado = <T>(peticion: Observable<T>): Observable<Resultado<T>> =>
  peticion.pipe(
    map((data): Resultado<T> => ({ ok: true, data })),
    catchError((e: HttpErrorResponse) => of<Resultado<T>>({ ok: false, mensaje: mensajeDeError(e) })),
  );
