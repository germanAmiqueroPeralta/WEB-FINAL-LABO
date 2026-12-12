import { z } from 'zod';

export const TIPOS_MOVIMIENTO = ['ENTRADA', 'SALIDA', 'MERMA'] as const;
export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number] | 'AJUSTE';

export const LOTE_REGEX = /^L-[A-Z0-9]{4,10}$/;

export const movimientoSchema = z
  .strictObject({
    // Lo genera el dispositivo. Si la cola reenvía el mismo movimiento, la API lo reconoce.
    uuid: z.string().min(8, 'Falta el identificador del movimiento'),
    productoId: z.string().min(1, 'Seleccione un producto'),
    tipo: z.enum(TIPOS_MOVIMIENTO, { error: 'Seleccione el tipo de movimiento' }),
    cantidad: z
      .number({ error: 'La cantidad es obligatoria' })
      .int('La cantidad debe ser un número entero')
      .positive('La cantidad debe ser mayor a 0'),
    lote: z
      .string()
      .regex(LOTE_REGEX, 'El lote empieza con L- y lleva de 4 a 10 letras o números')
      .nullable(),
    motivo: z.string().trim().max(120, 'El motivo no puede pasar de 120 caracteres'),
    fecha: z.iso.datetime('La fecha del movimiento no es válida'),
  })
  .refine((m) => m.tipo !== 'ENTRADA' || !!m.lote, {
    path: ['lote'],
    message: 'Toda entrada debe indicar el lote',
  })
  .refine((m) => m.tipo !== 'MERMA' || m.motivo.length >= 4, {
    path: ['motivo'],
    message: 'Explique el motivo de la merma',
  });

export type MovimientoInput = z.infer<typeof movimientoSchema>;

export interface Movimiento {
  id: string;
  uuid: string;
  productoId: string;
  tipo: TipoMovimiento;
  /** Con signo: positivo suma al stock, negativo resta. */
  delta: number;
  lote: string | null;
  motivo: string;
  fecha: string;
  rol: Rol;
  /** Solo en ajustes inversos: id del movimiento que corrigen. */
  anulaA: string | null;
}

export type Rol = 'supervisor' | 'operador';

export const deltaDe = (tipo: (typeof TIPOS_MOVIMIENTO)[number], cantidad: number) =>
  tipo === 'ENTRADA' ? cantidad : -cantidad;

/** El stock nunca se guarda: siempre es la suma del kardex. */
export const calcularStock = (movimientos: Pick<Movimiento, 'productoId' | 'delta'>[], productoId: string) =>
  movimientos.reduce((suma, m) => (m.productoId === productoId ? suma + m.delta : suma), 0);

export const hayStock = (stockActual: number, delta: number) => stockActual + delta >= 0;
