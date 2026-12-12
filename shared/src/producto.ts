import { z } from 'zod';

export const SKU_REGEX = /^[A-Z]{3}-\d{4}$/;
export const BARRAS_REGEX = /^\d{8,13}$/;

export const CATEGORIAS = [
  'Analgésicos',
  'Antibióticos',
  'Antihistamínicos',
  'Gastrointestinal',
  'Vitaminas',
  'Primeros auxilios',
  'Cuidado personal',
  'Equipos médicos',
] as const;

const monto = (campo: string) =>
  z
    .number({ error: `${campo} es obligatorio` })
    .positive(`${campo} debe ser mayor a 0`)
    .max(99999, `${campo} es demasiado alto`);

// Reglas de cada campo por separado. La web las usa control por control.
export const camposProducto = {
  sku: z
    .string({ error: 'El SKU es obligatorio' })
    .min(1, 'El SKU es obligatorio')
    .regex(SKU_REGEX, 'Use tres letras mayúsculas, guion y cuatro dígitos (ej. MED-4821)'),
  codigoBarras: z
    .string({ error: 'El código de barras es obligatorio' })
    .min(1, 'El código de barras es obligatorio')
    .regex(BARRAS_REGEX, 'El código de barras tiene entre 8 y 13 dígitos'),
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(1, 'El nombre es obligatorio')
    .min(4, 'El nombre necesita al menos 4 caracteres')
    .max(80, 'El nombre no puede pasar de 80 caracteres'),
  categoria: z.enum(CATEGORIAS, { error: 'Seleccione una categoría' }),
  proveedorId: z.string({ error: 'Seleccione un proveedor' }).min(1, 'Seleccione un proveedor'),
  costoCompra: monto('El costo de compra'),
  precioVenta: monto('El precio de venta'),
  stockMinimo: z
    .number({ error: 'El stock mínimo es obligatorio' })
    .int('El stock mínimo debe ser un número entero')
    .positive('El stock mínimo debe ser mayor a 0'),
  esPerecedero: z.boolean(),
  fechaVencimiento: z.iso.date('Ingrese una fecha válida').nullable(),
};

/** La venta tiene que dejar ganancia: precio de venta estrictamente mayor al costo. */
export const precioRentable = (costo: number, venta: number) => venta > costo;

// strictObject: si alguien manda stockActual en el cuerpo, la API lo rechaza.
// El stock solo cambia registrando movimientos.
export const productoSchema = z
  .strictObject(camposProducto)
  .refine((p) => precioRentable(p.costoCompra, p.precioVenta), {
    path: ['precioVenta'],
    message: 'El precio de venta debe ser mayor al costo de compra',
  })
  .refine((p) => !p.esPerecedero || !!p.fechaVencimiento, {
    path: ['fechaVencimiento'],
    message: 'Un producto perecedero necesita fecha de vencimiento',
  })
  .refine((p) => p.esPerecedero || !p.fechaVencimiento, {
    path: ['fechaVencimiento'],
    message: 'Solo los productos perecederos llevan fecha de vencimiento',
  });

export type ProductoInput = z.infer<typeof productoSchema>;

export interface Producto extends ProductoInput {
  id: string;
  stockActual: number;
  activo: boolean;
}

export type EstadoStock = 'normal' | 'critico';

/** Punto de reorden: el producto entra en alerta cuando llega al mínimo o baja de él. */
export const estadoStock = (p: { stockActual: number; stockMinimo: number }): EstadoStock =>
  p.stockActual <= p.stockMinimo ? 'critico' : 'normal';
