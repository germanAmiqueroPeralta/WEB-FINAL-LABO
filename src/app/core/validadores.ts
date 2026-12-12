import { AbstractControl, AsyncValidatorFn, FormControl, FormGroupDirective, NgForm, ValidatorFn } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { precioRentable } from '@farmastock/shared';
import { Observable, catchError, debounceTime, distinctUntilChanged, first, map, of, startWith, switchMap } from 'rxjs';
import type { ZodType } from 'zod';

/** Lleva una regla Zod de la capa compartida a un control de Angular. */
export const campoZod =
  (regla: ZodType): ValidatorFn =>
  (control) => {
    const r = regla.safeParse(control.value);
    return r.success ? null : { regla: r.error.issues[0].message };
  };

/** Validador del grupo de precios: compara los dos campos entre sí. */
export const precioMayorQueCosto: ValidatorFn = (grupo) => {
  const { costoCompra, precioVenta } = grupo.value;
  if (costoCompra == null || precioVenta == null) return null; // ya lo marca "obligatorio"
  return precioRentable(costoCompra, precioVenta) ? null : { precioNoRentable: true };
};

/**
 * Pregunta a la API si el código ya existe mientras se escribe. Angular solo lo
 * ejecuta cuando las validaciones síncronas pasan, o sea con el formato completo.
 */
export const codigoDisponible =
  (existe: (codigo: string) => Observable<boolean>, mensaje: string): AsyncValidatorFn =>
  (control: AbstractControl) =>
    control.valueChanges.pipe(
      startWith(control.value),
      debounceTime(350),
      distinctUntilChanged(),
      switchMap((codigo) => existe(codigo)),
      map((ocupado) => (ocupado ? { regla: mensaje } : null)),
      // Si la API no responde no se bloquea el formulario: al guardar se vuelve a revisar.
      catchError(() => of(null)),
      first(),
    );

/** Pinta en rojo el precio de venta cuando el error está en el grupo y no en el campo. */
export class ErrorDeGrupo implements ErrorStateMatcher {
  isErrorState(control: FormControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const tocado = !!control && (control.touched || !!form?.submitted);
    return tocado && (control.invalid || !!control.parent?.hasError('precioNoRentable'));
  }
}
