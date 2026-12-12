import { z } from 'zod';

export interface LineaConteo {
  productoId: string;
  codigoBarras: string;
  nombre: string;
  cantidad: number;
}

/** Si el código ya está en la lista suma 1; si no, agrega la fila. */
export function registrarEscaneo(
  lista: LineaConteo[],
  producto: { id: string; codigoBarras: string; nombre: string },
): LineaConteo[] {
  const existe = lista.some((l) => l.codigoBarras === producto.codigoBarras);
  if (existe) {
    return lista.map((l) =>
      l.codigoBarras === producto.codigoBarras ? { ...l, cantidad: l.cantidad + 1 } : l,
    );
  }
  return [
    ...lista,
    { productoId: producto.id, codigoBarras: producto.codigoBarras, nombre: producto.nombre, cantidad: 1 },
  ];
}

export const ajusteSchema = z.strictObject({
  productoId: z.string().min(1, 'Seleccione un producto'),
  cantidadContada: z.number().int('El conteo debe ser entero').nonnegative('El conteo no puede ser negativo'),
  motivo: z.string().trim().min(4, 'Indique el motivo del ajuste').max(120),
});

export type AjusteInput = z.infer<typeof ajusteSchema>;

export interface Ajuste extends AjusteInput {
  id: string;
  stockSistema: number;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  fecha: string;
}
