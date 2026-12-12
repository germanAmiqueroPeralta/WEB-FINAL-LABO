// Genera db.json con el catálogo inicial: node api/seed.mjs
import { writeFileSync } from 'node:fs';

const proveedores = [
  { id: '1', ruc: '20100123451', nombre: 'Distribuidora Andina Salud', contacto: 'ventas@andinasalud.test', telefono: '066-311200' },
  { id: '2', ruc: '20455667782', nombre: 'Droguería Huamanga', contacto: 'pedidos@droghuamanga.test', telefono: '066-314455' },
  { id: '3', ruc: '20511223343', nombre: 'Medic Import Sur', contacto: 'contacto@medicsur.test', telefono: '01-4450099' },
  { id: '4', ruc: '20600998874', nombre: 'Laboratorios Wari', contacto: 'comercial@labwari.test', telefono: '01-6127788' },
];

// sku, nombre, categoría, proveedor, costo, venta, mínimo, vencimiento, [entrada, salida]
const A = 'Analgésicos', B = 'Antibióticos', H = 'Antihistamínicos', G = 'Gastrointestinal';
const V = 'Vitaminas', P = 'Primeros auxilios', C = 'Cuidado personal', E = 'Equipos médicos';
const filas = [
  ['MED-4821', 'Paracetamol 500mg Caja x 20', A, 1, 4.5, 8, 20, '2027-08-15', [60, 48]],
  ['MED-4822', 'Paracetamol 1g Caja x 10', A, 1, 5.2, 9.5, 15, '2027-10-30', [50, 14]],
  ['MED-4830', 'Ibuprofeno 400mg Caja x 20', A, 2, 6.1, 11, 20, '2027-05-20', [80, 35]],
  ['MED-4831', 'Ibuprofeno 100mg/5ml Jarabe 120ml', A, 2, 7.8, 13.5, 10, '2027-03-12', [24, 17]],
  ['MED-4835', 'Naproxeno 550mg Caja x 10', A, 4, 5.9, 10.8, 12, '2027-11-01', [40, 9]],
  ['MED-4840', 'Diclofenaco 50mg Caja x 20', A, 4, 4.2, 7.9, 15, '2027-09-18', [45, 20]],
  ['MED-4841', 'Diclofenaco Gel 1% Tubo 50g', A, 4, 8.4, 15, 8, '2028-01-25', [20, 14]],
  ['MED-4850', 'Ácido acetilsalicílico 100mg Caja x 30', A, 1, 3.6, 6.8, 15, '2028-02-10', [60, 12]],
  ['ANT-1001', 'Amoxicilina 500mg Caja x 21', B, 2, 9.8, 17.5, 15, '2027-04-30', [50, 38]],
  ['ANT-1002', 'Amoxicilina 250mg/5ml Suspensión', B, 2, 8.7, 15.9, 10, '2027-02-28', [30, 11]],
  ['ANT-1010', 'Azitromicina 500mg Caja x 3', B, 3, 7.4, 14, 12, '2027-07-07', [40, 16]],
  ['ANT-1015', 'Ciprofloxacino 500mg Caja x 10', B, 3, 6.9, 12.5, 12, '2027-12-15', [36, 10]],
  ['ANT-1020', 'Cefalexina 500mg Caja x 20', B, 4, 14.2, 24, 8, '2027-06-22', [20, 13]],
  ['ANT-1025', 'Clindamicina 300mg Caja x 16', B, 4, 16.5, 28.9, 6, '2027-08-03', [18, 7]],
  ['ALE-2001', 'Loratadina 10mg Caja x 10', H, 1, 2.8, 5.5, 15, '2028-03-14', [60, 22]],
  ['ALE-2002', 'Cetirizina 10mg Caja x 10', H, 1, 3.1, 6, 15, '2028-01-09', [50, 36]],
  ['ALE-2005', 'Clorfenamina 4mg Caja x 20', H, 2, 2.2, 4.5, 20, '2027-10-11', [70, 25]],
  ['ALE-2010', 'Desloratadina Jarabe 60ml', H, 3, 11.3, 19.9, 6, '2027-05-05', [16, 5]],
  ['GAS-3001', 'Omeprazol 20mg Caja x 30', G, 2, 6.6, 12, 20, '2027-09-29', [75, 41]],
  ['GAS-3002', 'Ranitidina 150mg Caja x 20', G, 2, 5.1, 9.2, 10, '2027-01-31', [20, 12]],
  ['GAS-3005', 'Loperamida 2mg Caja x 10', G, 1, 2.4, 4.9, 12, '2028-04-17', [40, 13]],
  ['GAS-3008', 'Sales de rehidratación oral Sobre', G, 1, 1.1, 2.5, 40, '2028-06-30', [150, 118]],
  ['GAS-3012', 'Hidróxido de aluminio Suspensión 150ml', G, 4, 7.2, 12.9, 8, '2027-07-19', [24, 9]],
  ['GAS-3015', 'Simeticona Gotas 15ml', G, 4, 6.8, 12.2, 8, '2027-11-23', [22, 8]],
  ['VIT-5001', 'Vitamina C 1g Efervescente x 10', V, 3, 5.5, 10.5, 15, '2027-12-01', [60, 29]],
  ['VIT-5002', 'Complejo B Caja x 30', V, 3, 7.9, 14.5, 10, '2028-02-20', [35, 12]],
  ['VIT-5005', 'Vitamina D3 2000UI Frasco x 60', V, 3, 18.4, 32, 6, '2028-05-08', [18, 13]],
  ['VIT-5010', 'Multivitamínico infantil Jarabe 240ml', V, 4, 15.6, 26.9, 6, '2027-06-14', [15, 4]],
  ['VIT-5012', 'Sulfato ferroso 300mg Caja x 30', V, 1, 4.3, 8.2, 12, '2028-01-17', [40, 18]],
  ['AUX-6001', 'Alcohol medicinal 70° Frasco 500ml', P, 1, 4.9, 8.5, 20, '2028-08-08', [70, 33]],
  ['AUX-6002', 'Agua oxigenada 120ml', P, 1, 1.9, 3.8, 15, '2027-10-02', [45, 31]],
  ['AUX-6003', 'Gasa estéril 10x10 Paquete x 10', P, 2, 3.3, 6.5, 20, '2029-01-15', [80, 37]],
  ['AUX-6004', 'Venda elástica 4 pulgadas', P, 2, 2.7, 5.5, 15, null, [50, 21]],
  ['AUX-6005', 'Esparadrapo 5cm x 4.5m', P, 2, 4.4, 8.3, 10, null, [30, 22]],
  ['AUX-6008', 'Yodopovidona Solución 60ml', P, 4, 5.7, 10.2, 8, '2027-12-27', [25, 8]],
  ['CUI-7001', 'Protector solar FPS 50 Frasco 120ml', C, 3, 24.5, 42, 8, '2028-03-03', [24, 9]],
  ['CUI-7002', 'Jabón antiséptico 90g', C, 1, 3.2, 5.9, 20, null, [60, 28]],
  ['CUI-7005', 'Alcohol en gel 250ml', C, 1, 4.1, 7.5, 15, '2028-07-21', [50, 24]],
  ['CUI-7010', 'Mascarilla quirúrgica Caja x 50', C, 3, 8.8, 16, 15, null, [60, 46]],
  ['EQU-8001', 'Termómetro digital', E, 3, 9.5, 18, 8, null, [25, 10]],
  ['EQU-8002', 'Tensiómetro digital de brazo', E, 3, 78, 129.9, 3, null, [8, 5]],
  ['EQU-8003', 'Oxímetro de pulso', E, 3, 32, 59, 4, null, [12, 4]],
  ['EQU-8005', 'Jeringa descartable 5ml x 100', E, 2, 18.6, 31.5, 5, '2029-04-10', [15, 6]],
  ['EQU-8010', 'Nebulizador de pistón', E, 3, 115, 189, 2, null, [1, 0]],
];

const ean13 = (n) => {
  const base = `7750${String(n).padStart(8, '0')}`;
  const suma = [...base].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (suma % 10)) % 10);
};

const productos = [];
const movimientos = [];
const mover = (productoId, tipo, delta, lote, motivo, fecha, rol) =>
  movimientos.push({
    id: '', uuid: `seed-${productoId}-${tipo}-${fecha.slice(0, 10)}`, productoId, tipo, delta, lote, motivo, fecha, rol, anulaA: null,
  });

filas.forEach(([sku, nombre, categoria, prov, costoCompra, precioVenta, stockMinimo, vence, [entra, sale]], i) => {
  const id = String(101 + i);
  productos.push({
    id, sku, codigoBarras: ean13(10210 + i * 37), nombre, categoria, proveedorId: String(prov),
    costoCompra, precioVenta, stockMinimo, esPerecedero: !!vence, fechaVencimiento: vence, activo: true,
  });
  const dia = (d, h) => new Date(Date.UTC(2026, 10, d, 13 + h, (i * 7) % 60)).toISOString();
  mover(id, 'ENTRADA', entra, `L-${sku.slice(0, 3)}${2600 + i}`, 'Compra a proveedor', dia(3 + (i % 5), 0), 'supervisor');
  const primera = Math.ceil(sale * 0.6);
  if (primera) mover(id, 'SALIDA', -primera, null, 'Venta en mostrador', dia(14 + (i % 6), 2), 'operador');
  if (sale - primera) mover(id, 'SALIDA', -(sale - primera), null, 'Venta en mostrador', dia(23 + (i % 6), 5), 'operador');
});

movimientos.sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((m, i) => (m.id = String(i + 1)));

const datos = JSON.stringify({ productos, movimientos, ajustes: [], proveedores }, null, 2) + '\n';
writeFileSync(new URL('./db.json', import.meta.url), datos); // la que usa la API
writeFileSync(new URL('./db.semilla.json', import.meta.url), datos); // copia intacta para las pruebas
console.log(`db.json: ${productos.length} productos, ${movimientos.length} movimientos`);
