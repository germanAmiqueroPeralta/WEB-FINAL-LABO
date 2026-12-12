// Prueba las reglas del servidor con peticiones reales sobre una copia de db.json.
// Uso: npm run test:api
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const temporal = mkdtempSync(join(tmpdir(), 'farmastock-'));
const PUERTO = 3999;
let servidor;

const llamar = async (metodo, ruta, cuerpo, rol = 'supervisor') => {
  const r = await fetch(`http://localhost:${PUERTO}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Rol': rol },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  return { estado: r.status, datos: await r.json() };
};
const stockDe = async (id) => (await llamar('GET', `/productos/${id}`)).datos.stockActual;
let n = 0;
const salida = (productoId, cantidad) => ({
  uuid: `prueba-${++n}-${Date.now()}`, productoId, tipo: 'SALIDA', cantidad, lote: null, motivo: 'Prueba', fecha: new Date().toISOString(),
});

before(async () => {
  const DB = join(temporal, 'db.json');
  copyFileSync(join(aqui, 'db.semilla.json'), DB);
  servidor = spawn(process.execPath, [join(aqui, 'node_modules/tsx/dist/cli.mjs'), join(aqui, 'server.ts')], {
    env: { ...process.env, DB, PORT: String(PUERTO), RETARDO_MS: '0' },
  });
  servidor.stderr.pipe(process.stderr);
  await new Promise((listo) => servidor.stdout.once('data', listo));
});
after(async () => {
  servidor.kill();
  await new Promise((r) => servidor.once('exit', r));
  rmSync(temporal, { recursive: true, force: true });
});

test('dos salidas simultáneas del último artículo: pasa una y la otra recibe 409', async () => {
  const id = '144'; // Nebulizador, queda 1 unidad
  assert.equal(await stockDe(id), 1);
  const r = await Promise.all([llamar('POST', '/movimientos', salida(id, 1)), llamar('POST', '/movimientos', salida(id, 1))]);
  assert.deepEqual(r.map((x) => x.estado).sort(), [201, 409]);
  assert.equal(r.find((x) => x.estado === 409).datos.codigo, 'STOCK_INSUFICIENTE');
  assert.equal(await stockDe(id), 0);
});

test('un movimiento confirmado no se edita ni se borra', async () => {
  for (const metodo of ['PUT', 'PATCH', 'DELETE']) {
    assert.equal((await llamar(metodo, '/movimientos/1', { delta: 999 })).estado, 405);
  }
});

test('el ajuste inverso devuelve el stock y solo se aplica una vez', async () => {
  const antes = await stockDe('102');
  const { datos: m } = await llamar('POST', '/movimientos', salida('102', 5));
  assert.equal(await stockDe('102'), antes - 5);
  assert.equal((await llamar('POST', `/movimientos/${m.id}/reversa`)).estado, 201);
  assert.equal(await stockDe('102'), antes);
  assert.equal((await llamar('POST', `/movimientos/${m.id}/reversa`)).estado, 409);
});

test('reenviar el mismo movimiento no descuenta dos veces', async () => {
  const antes = await stockDe('103');
  const m = salida('103', 2);
  await llamar('POST', '/movimientos', m);
  await llamar('POST', '/movimientos', m);
  assert.equal(await stockDe('103'), antes - 2);
});

const nuevo = {
  sku: 'VIT-9001', codigoBarras: '7751234567890', nombre: 'Zinc 50mg Caja x 30', categoria: 'Vitaminas', proveedorId: '3',
  costoCompra: 6, precioVenta: 11, stockMinimo: 5, esPerecedero: false, fechaVencimiento: null,
};

test('SKU y código de barras son únicos', async () => {
  assert.equal((await llamar('POST', '/productos', { ...nuevo, sku: 'MED-4821' })).estado, 409);
  assert.equal((await llamar('POST', '/productos', { ...nuevo, codigoBarras: '7750000102107' })).estado, 409);
});

test('el stock no se puede escribir a mano', async () => {
  assert.equal((await llamar('POST', '/productos', { ...nuevo, stockActual: 500 })).estado, 422);
});

test('el operador no crea, no cambia precios y no elimina productos', async () => {
  assert.equal((await llamar('POST', '/productos', nuevo, 'operador')).estado, 403);
  assert.equal((await llamar('PUT', '/productos/101', nuevo, 'operador')).estado, 403);
  assert.equal((await llamar('DELETE', '/productos/101', undefined, 'operador')).estado, 403);
});

test('con historial se descontinúa; sin historial se elimina', async () => {
  assert.equal((await llamar('DELETE', '/productos/105')).datos.resultado, 'descontinuado');
  assert.equal((await llamar('GET', '/productos/105')).datos.activo, false);
  const { datos: p } = await llamar('POST', '/productos', nuevo);
  assert.equal((await llamar('DELETE', `/productos/${p.id}`)).datos.resultado, 'eliminado');
  assert.equal((await llamar('GET', `/productos/${p.id}`)).estado, 404);
});

test('el conteo físico cambia el stock recién al aprobarlo', async () => {
  const antes = await stockDe('110');
  const { datos: a } = await llamar('POST', '/ajustes', { productoId: '110', cantidadContada: antes - 3, motivo: 'Conteo de prueba' }, 'operador');
  assert.equal(await stockDe('110'), antes);
  assert.equal((await llamar('POST', `/ajustes/${a.id}/aprobar`, undefined, 'operador')).estado, 403);
  await llamar('POST', `/ajustes/${a.id}/aprobar`);
  assert.equal(await stockDe('110'), antes - 3);
});

test('no se borra un proveedor con productos', async () => {
  assert.equal((await llamar('DELETE', '/proveedores/1')).estado, 409);
});
