// API del inventario: json-server como base (db.json) y, encima, las reglas
// de negocio que un json-server pelado no controla.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ajusteSchema,
  calcularStock,
  deltaDe,
  estadoStock,
  hayStock,
  movimientoSchema,
  productoSchema,
  type Ajuste,
  type Movimiento,
  type Producto,
  type Rol,
} from '../shared/src/index';

const require = createRequire(import.meta.url);
const jsonServer = require('json-server');

const aqui = dirname(fileURLToPath(import.meta.url));
const PUERTO = Number(process.env['PORT'] ?? 3000);
// Latencia artificial para que se note la barra de carga al probar en local.
const RETARDO = Number(process.env['RETARDO_MS'] ?? 250);

const app = jsonServer.create();
const router = jsonServer.router(process.env['DB'] ?? join(aqui, 'db.json'));
const db = router.db;

app.use(jsonServer.defaults({ logger: false }));
app.use(jsonServer.bodyParser);
app.use((_req: any, _res: any, next: any) => setTimeout(next, RETARDO));

type ProductoBD = Omit<Producto, 'stockActual'>;

const movimientos = (): Movimiento[] => db.get('movimientos').value();
const productos = (): ProductoBD[] => db.get('productos').value();
const conStock = (p: ProductoBD): Producto => ({ ...p, stockActual: calcularStock(movimientos(), p.id) });
const nuevoId = (coleccion: string) =>
  String(Math.max(0, ...db.get(coleccion).value().map((x: any) => Number(x.id))) + 1);

const error = (res: any, estado: number, codigo: string, mensaje: string) =>
  res.status(estado).json({ codigo, mensaje });

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// El rol llega en una cabecera. En un sistema real saldría del token de sesión.
const rolDe = (req: any): Rol => (req.get('X-Rol') === 'supervisor' ? 'supervisor' : 'operador');
const soloSupervisor = (req: any, res: any, next: any) =>
  rolDe(req) === 'supervisor'
    ? next()
    : error(res, 403, 'SIN_PERMISO', 'Esta operación solo la puede hacer un supervisor');

// ---------- Productos ----------
app.get('/productos', (req: any, res: any) => {
  const { q = '', categoria = '', soloCriticos, sku, codigoBarras, inactivos } = req.query;
  const texto = sinTildes(String(q).trim());
  let lista = productos().map(conStock);
  if (sku) return res.json(lista.filter((p) => p.sku === String(sku).toUpperCase()));
  if (codigoBarras) return res.json(lista.filter((p) => p.codigoBarras === codigoBarras));
  if (inactivos !== 'true') lista = lista.filter((p) => p.activo);
  if (texto) lista = lista.filter((p) => sinTildes(`${p.sku} ${p.nombre} ${p.codigoBarras}`).includes(texto));
  if (categoria) lista = lista.filter((p) => p.categoria === categoria);
  if (soloCriticos === 'true') lista = lista.filter((p) => estadoStock(p) === 'critico');
  res.json(lista);
});

app.get('/productos/:id', (req: any, res: any) => {
  const p = productos().find((x) => x.id === req.params.id);
  return p ? res.json(conStock(p)) : error(res, 404, 'NO_EXISTE', 'El producto no existe');
});

const repetido = (dato: { sku: string; codigoBarras: string }, id?: string) => {
  const otros = productos().filter((p) => p.id !== id);
  if (otros.some((p) => p.sku === dato.sku)) return `El SKU ${dato.sku} ya está registrado`;
  if (otros.some((p) => p.codigoBarras === dato.codigoBarras))
    return `El código de barras ${dato.codigoBarras} ya pertenece a otro producto`;
  return null;
};

app.post('/productos', soloSupervisor, (req: any, res: any) => {
  const r = productoSchema.safeParse(req.body);
  if (!r.success) return error(res, 422, 'DATOS_INVALIDOS', r.error.issues[0].message);
  const choque = repetido(r.data);
  if (choque) return error(res, 409, 'CODIGO_DUPLICADO', choque);
  const nuevo = { id: nuevoId('productos'), ...r.data, activo: true };
  db.get('productos').push(nuevo).write();
  res.status(201).json(conStock(nuevo));
});

app.put('/productos/:id', soloSupervisor, (req: any, res: any) => {
  const actual = productos().find((p) => p.id === req.params.id);
  if (!actual) return error(res, 404, 'NO_EXISTE', 'El producto no existe');
  const r = productoSchema.safeParse(req.body);
  if (!r.success) return error(res, 422, 'DATOS_INVALIDOS', r.error.issues[0].message);
  if (r.data.sku !== actual.sku) return error(res, 409, 'SKU_FIJO', 'El SKU no se puede modificar');
  const choque = repetido(r.data, actual.id);
  if (choque) return error(res, 409, 'CODIGO_DUPLICADO', choque);
  db.get('productos').find({ id: actual.id }).assign(r.data).write();
  res.json(conStock({ ...actual, ...r.data }));
});
app.patch('/productos/:id', (_req: any, res: any) =>
  error(res, 405, 'NO_PERMITIDO', 'Use PUT con el producto completo'),
);

app.delete('/productos/:id', soloSupervisor, (req: any, res: any) => {
  const actual = productos().find((p) => p.id === req.params.id);
  if (!actual) return error(res, 404, 'NO_EXISTE', 'El producto no existe');
  if (movimientos().some((m) => m.productoId === actual.id)) {
    db.get('productos').find({ id: actual.id }).assign({ activo: false }).write();
    return res.json({ resultado: 'descontinuado' });
  }
  db.get('productos').remove({ id: actual.id }).write();
  res.json({ resultado: 'eliminado' });
});

// ---------- Movimientos (kardex) ----------
const guardarMovimiento = (m: Omit<Movimiento, 'id'>): Movimiento => {
  const nuevo = { id: nuevoId('movimientos'), ...m };
  db.get('movimientos').push(nuevo).write();
  return nuevo;
};

app.get('/movimientos', (req: any, res: any) => {
  const { productoId } = req.query;
  const lista = movimientos().filter((m) => !productoId || m.productoId === productoId);
  res.json([...lista].sort((a, b) => b.fecha.localeCompare(a.fecha) || Number(b.id) - Number(a.id)));
});

app.post('/movimientos', (req: any, res: any) => {
  const r = movimientoSchema.safeParse(req.body);
  if (!r.success) return error(res, 422, 'DATOS_INVALIDOS', r.error.issues[0].message);
  const { cantidad, ...dato } = r.data;

  const yaEnviado = movimientos().find((m) => m.uuid === dato.uuid);
  if (yaEnviado) return res.json(yaEnviado);

  const producto = productos().find((p) => p.id === dato.productoId);
  if (!producto?.activo) return error(res, 404, 'NO_EXISTE', 'El producto no existe o está descontinuado');

  // Node atiende esto sin interrupciones: entre leer el stock y escribir no entra
  // otra petición, así que de dos salidas simultáneas solo pasa la primera.
  const delta = deltaDe(dato.tipo, cantidad);
  const stock = calcularStock(movimientos(), producto.id);
  if (!hayStock(stock, delta)) {
    return error(
      res,
      409,
      'STOCK_INSUFICIENTE',
      `${producto.nombre}: se pidieron ${cantidad} y quedan ${stock}. Revise el inventario físico.`,
    );
  }
  res.status(201).json(guardarMovimiento({ ...dato, delta, rol: rolDe(req), anulaA: null }));
});

app.post('/movimientos/:id/reversa', soloSupervisor, (req: any, res: any) => {
  const original = movimientos().find((m) => m.id === req.params.id);
  if (!original) return error(res, 404, 'NO_EXISTE', 'El movimiento no existe');
  if (original.anulaA) return error(res, 409, 'ES_REVERSA', 'Un ajuste inverso no se puede revertir');
  if (movimientos().some((m) => m.anulaA === original.id))
    return error(res, 409, 'YA_REVERTIDO', 'Este movimiento ya tiene un ajuste inverso');
  const delta = -original.delta;
  const stock = calcularStock(movimientos(), original.productoId);
  if (!hayStock(stock, delta))
    return error(res, 409, 'STOCK_INSUFICIENTE', `No se puede revertir: quedan ${stock} unidades`);
  res.status(201).json(
    guardarMovimiento({
      uuid: `rev-${original.uuid}`,
      productoId: original.productoId,
      tipo: 'AJUSTE',
      delta,
      lote: original.lote,
      motivo: `Ajuste inverso del movimiento ${original.id}`,
      fecha: new Date().toISOString(),
      rol: 'supervisor',
      anulaA: original.id,
    }),
  );
});

app.all('/movimientos/:id', (req: any, res: any, next: any) =>
  req.method === 'GET'
    ? next()
    : error(res, 405, 'MOVIMIENTO_INMUTABLE', 'Un movimiento confirmado no se edita ni se borra; use un ajuste inverso'),
);

// ---------- Ajustes por conteo físico ----------
app.post('/ajustes', (req: any, res: any) => {
  const r = ajusteSchema.safeParse(req.body);
  if (!r.success) return error(res, 422, 'DATOS_INVALIDOS', r.error.issues[0].message);
  if (!productos().some((p) => p.id === r.data.productoId))
    return error(res, 404, 'NO_EXISTE', 'El producto no existe');
  const nuevo: Ajuste = {
    id: nuevoId('ajustes'),
    ...r.data,
    stockSistema: calcularStock(movimientos(), r.data.productoId),
    estado: 'PENDIENTE',
    fecha: new Date().toISOString(),
  };
  db.get('ajustes').push(nuevo).write();
  res.status(201).json(nuevo);
});

app.post('/ajustes/:id/:decision(aprobar|rechazar)', soloSupervisor, (req: any, res: any) => {
  const ajuste: Ajuste | undefined = db.get('ajustes').find({ id: req.params.id }).value();
  if (!ajuste) return error(res, 404, 'NO_EXISTE', 'El ajuste no existe');
  if (ajuste.estado !== 'PENDIENTE') return error(res, 409, 'YA_RESUELTO', 'El ajuste ya fue resuelto');
  const aprobar = req.params.decision === 'aprobar';
  // Se corrige la diferencia hallada al contar, no se pisa el stock: si hubo
  // ventas después del conteo, siguen contando.
  const delta = ajuste.cantidadContada - ajuste.stockSistema;
  if (aprobar && delta !== 0) {
    const stock = calcularStock(movimientos(), ajuste.productoId);
    if (!hayStock(stock, delta))
      return error(res, 409, 'STOCK_INSUFICIENTE', `El ajuste dejaría el stock en negativo (quedan ${stock})`);
    guardarMovimiento({
      uuid: `ajuste-${ajuste.id}`,
      productoId: ajuste.productoId,
      tipo: 'AJUSTE',
      delta,
      lote: null,
      motivo: `Conteo físico: ${ajuste.motivo}`,
      fecha: new Date().toISOString(),
      rol: 'supervisor',
      anulaA: null,
    });
  }
  const estado = aprobar ? 'APROBADO' : 'RECHAZADO';
  db.get('ajustes').find({ id: ajuste.id }).assign({ estado }).write();
  res.json({ ...ajuste, estado });
});
app.all('/ajustes/:id', (req: any, res: any, next: any) =>
  req.method === 'GET' ? next() : error(res, 405, 'NO_PERMITIDO', 'Un ajuste solo se aprueba o se rechaza'),
);

// ---------- Proveedores: CRUD directo de json-server ----------
app.use('/proveedores', (req: any, res: any, next: any) =>
  req.method === 'GET' ? next() : soloSupervisor(req, res, next),
);

// json-server borra en cascada lo que apunta al registro eliminado: sin este
// control, quitar un proveedor se llevaría también sus productos.
app.delete('/proveedores/:id', (req: any, res: any, next: any) =>
  productos().some((p) => p.proveedorId === req.params.id)
    ? error(res, 409, 'PROVEEDOR_EN_USO', 'El proveedor tiene productos asociados')
    : next(),
);

app.use(router);
app.listen(PUERTO, () => console.log(`API de inventario en http://localhost:${PUERTO}`));
