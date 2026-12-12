import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  deltaDe, hayStock, movimientoSchema, sincronizarCola,
  type MovimientoInput, type Producto, type Rechazo,
} from '@farmastock/shared';
import { enviarMovimiento, traerCatalogo } from './api';

const leer = async <T,>(clave: string, porDefecto: T): Promise<T> => {
  const texto = await AsyncStorage.getItem(clave);
  return texto ? JSON.parse(texto) : porDefecto;
};
const nuevoUuid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export type DatosMovimiento = Pick<MovimientoInput, 'productoId' | 'tipo' | 'cantidad' | 'lote' | 'motivo'>;

export function useInventario() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cola, setCola] = useState<MovimientoInput[]>([]);
  const [rechazos, setRechazos] = useState<Rechazo[]>([]);
  const [enLinea, setEnLinea] = useState(true);
  const colaRef = useRef<MovimientoInput[]>([]);
  const rechazosRef = useRef<Rechazo[]>([]);
  const ocupado = useRef(false);

  const guardarCola = useCallback(async (nueva: MovimientoInput[]) => {
    colaRef.current = nueva;
    setCola(nueva);
    await AsyncStorage.setItem('cola', JSON.stringify(nueva));
  }, []);

  const guardarRechazos = useCallback(async (nuevos: Rechazo[]) => {
    rechazosRef.current = nuevos;
    setRechazos(nuevos);
    await AsyncStorage.setItem('rechazos', JSON.stringify(nuevos));
  }, []);

  /** Primero vacía la cola y después refresca el catálogo, para leer el stock ya corregido. */
  const sincronizar = useCallback(async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      const r = await sincronizarCola(colaRef.current, enviarMovimiento);
      const resueltos = new Set([...r.enviados, ...r.rechazados.map((x) => x.movimiento)].map((m) => m.uuid));
      if (resueltos.size) await guardarCola(colaRef.current.filter((m) => !resueltos.has(m.uuid)));
      if (r.rechazados.length) await guardarRechazos([...r.rechazados, ...rechazosRef.current]);

      const catalogo = await traerCatalogo();
      setProductos(catalogo);
      setEnLinea(true);
      await AsyncStorage.setItem('catalogo', JSON.stringify(catalogo));
    } catch {
      setEnLinea(false);
    } finally {
      ocupado.current = false;
    }
  }, [guardarCola, guardarRechazos]);

  useEffect(() => {
    (async () => {
      colaRef.current = await leer<MovimientoInput[]>('cola', []);
      rechazosRef.current = await leer<Rechazo[]>('rechazos', []);
      setCola(colaRef.current);
      setRechazos(rechazosRef.current);
      setProductos(await leer<Producto[]>('catalogo', []));
      await sincronizar();
    })();
    const reloj = setInterval(sincronizar, 10_000);
    const estado = AppState.addEventListener('change', (s) => s === 'active' && sincronizar());
    return () => {
      clearInterval(reloj);
      estado.remove();
    };
  }, [sincronizar]);

  /** Stock del último catálogo descontando lo que todavía espera en la cola. */
  const stockLocal = useCallback(
    (p: Producto) =>
      cola.filter((m) => m.productoId === p.id).reduce((s, m) => s + deltaDe(m.tipo, m.cantidad), p.stockActual),
    [cola],
  );

  /** Devuelve el mensaje de error o null si el movimiento quedó registrado. */
  const registrar = useCallback(
    async (datos: DatosMovimiento): Promise<string | null> => {
      const r = movimientoSchema.safeParse({ ...datos, uuid: nuevoUuid(), fecha: new Date().toISOString() });
      if (!r.success) return r.error.issues[0].message;
      const producto = productos.find((p) => p.id === r.data.productoId);
      if (!producto) return 'El producto no está en el catálogo';
      if (!hayStock(stockLocal(producto), deltaDe(r.data.tipo, r.data.cantidad)))
        return `Stock insuficiente: quedan ${stockLocal(producto)}`;
      // Con o sin internet pasa por la cola, así el orden siempre se respeta.
      await guardarCola([...colaRef.current, r.data]);
      void sincronizar();
      return null;
    },
    [productos, stockLocal, guardarCola, sincronizar],
  );

  const descartarRechazo = (uuid: string) =>
    guardarRechazos(rechazosRef.current.filter((r) => r.movimiento.uuid !== uuid));

  return { productos, cola, rechazos, enLinea, stockLocal, registrar, sincronizar, descartarRechazo };
}

export type Inventario = ReturnType<typeof useInventario>;
