import {
  calcularStock, estadoStock, hayStock, movimientoSchema, productoSchema, registrarEscaneo, sincronizarCola,
  type MovimientoInput, type ResultadoEnvio,
} from '@farmastock/shared';

const mov = (uuid: string, fecha: string): MovimientoInput => ({
  uuid, fecha, productoId: '101', tipo: 'SALIDA', cantidad: 1, lote: null, motivo: '',
});

describe('Reglas compartidas (web, móvil y API)', () => {
  it('el stock es la suma del kardex y solo cuenta el producto pedido', () => {
    const kardex = [
      { productoId: '101', delta: 60 },
      { productoId: '101', delta: -48 },
      { productoId: '102', delta: 500 },
    ];
    expect(calcularStock(kardex, '101')).toBe(12);
  });

  it('no permite dejar el stock en negativo, pero sí en cero', () => {
    expect(hayStock(5, -5)).toBeTrue();
    expect(hayStock(5, -6)).toBeFalse();
  });

  it('marca crítico cuando el stock iguala al mínimo', () => {
    expect(estadoStock({ stockActual: 20, stockMinimo: 20 })).toBe('critico');
    expect(estadoStock({ stockActual: 21, stockMinimo: 20 })).toBe('normal');
  });

  it('rechaza un producto que intente fijar el stock a mano', () => {
    const r = productoSchema.safeParse({
      sku: 'MED-0001', codigoBarras: '7750000000011', nombre: 'Prueba', categoria: 'Vitaminas', proveedorId: '1',
      costoCompra: 1, precioVenta: 2, stockMinimo: 1, esPerecedero: false, fechaVencimiento: null, stockActual: 999,
    });
    expect(r.success).toBeFalse();
  });

  it('exige el lote en las entradas', () => {
    const entrada = { ...mov('uuid-0001', '2026-12-11T10:00:00.000Z'), tipo: 'ENTRADA' as const };
    expect(movimientoSchema.safeParse(entrada).success).toBeFalse();
    expect(movimientoSchema.safeParse({ ...entrada, lote: 'L-MED2701' }).success).toBeTrue();
  });

  it('al escanear un código repetido suma 1 en la misma fila', () => {
    const producto = { id: '101', codigoBarras: '7750000102107', nombre: 'Paracetamol' };
    const lista = registrarEscaneo(registrarEscaneo([], producto), producto);
    expect(lista.length).toBe(1);
    expect(lista[0].cantidad).toBe(2);
  });

  it('la cola se envía en orden cronológico aunque esté desordenada', async () => {
    const llegada: string[] = [];
    const cola = [mov('tercero-', '2026-12-11T12:00:00.000Z'), mov('primero-', '2026-12-11T08:00:00.000Z'), mov('segundo-', '2026-12-11T09:30:00.000Z')];
    await sincronizarCola(cola, async (m) => {
      llegada.push(m.uuid);
      return { estado: 'ok' };
    });
    expect(llegada).toEqual(['primero-', 'segundo-', 'tercero-']);
  });

  it('un rechazo por stock no detiene la cola; una caída de red sí', async () => {
    const cola = ['08', '09', '10', '11'].map((h) => mov(`mov-${h}00`, `2026-12-11T${h}:00:00.000Z`));
    const respuestas: ResultadoEnvio[] = [
      { estado: 'ok' },
      { estado: 'rechazado', mensaje: 'sin stock' },
      { estado: 'sin-conexion' },
    ];
    const r = await sincronizarCola(cola, async () => respuestas.shift()!);
    expect(r.enviados.map((m) => m.uuid)).toEqual(['mov-0800']);
    expect(r.rechazados[0].movimiento.uuid).toBe('mov-0900');
    expect(r.pendientes.map((m) => m.uuid)).toEqual(['mov-1000', 'mov-1100']);
  });
});
