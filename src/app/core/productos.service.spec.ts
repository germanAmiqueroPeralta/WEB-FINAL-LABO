import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Producto, ProductoInput } from '@farmastock/shared';
import { API_URL } from './api-url';
import { ProductosService } from './productos.service';
import type { Resultado } from './resultado';

const paracetamol: Producto = {
  id: '101',
  sku: 'MED-4821',
  codigoBarras: '7750000102107',
  nombre: 'Paracetamol 500mg Caja x 20',
  categoria: 'Analgésicos',
  proveedorId: '1',
  costoCompra: 4.5,
  precioVenta: 8,
  stockActual: 12,
  stockMinimo: 20,
  esPerecedero: true,
  fechaVencimiento: '2027-08-15',
  activo: true,
};

describe('ProductosService', () => {
  const url = `${API_URL}/productos`;
  let servicio: ProductosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(ProductosService);
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si quedó alguna petición que la prueba no esperaba.
  afterEach(() => http.verify());

  describe('buscarProductos', () => {
    it('hace un único GET con los tres filtros como query params', () => {
      let recibido: Producto[] = [];
      servicio.buscarProductos('para', 'Analgésicos', true).subscribe((p) => (recibido = p));

      const peticion = http.expectOne((r) => r.url === url);
      expect(peticion.request.method).toBe('GET');
      expect(peticion.request.params.get('q')).toBe('para');
      expect(peticion.request.params.get('categoria')).toBe('Analgésicos');
      expect(peticion.request.params.get('soloCriticos')).toBe('true');

      peticion.flush([paracetamol]);
      expect(recibido).toEqual([paracetamol]);
    });

    it('no envía los filtros vacíos', () => {
      servicio.buscarProductos('   ', '', false).subscribe();

      const peticion = http.expectOne(url);
      expect(peticion.request.params.keys()).toEqual([]);
      peticion.flush([]);
    });
  });

  describe('verificarSku', () => {
    it('devuelve true cuando la API encuentra el SKU', () => {
      let existe: boolean | undefined;
      servicio.verificarSku('MED-4821').subscribe((r) => (existe = r));

      http.expectOne(`${url}?sku=MED-4821`).flush([paracetamol]);
      expect(existe).toBeTrue();
    });

    it('devuelve false cuando el SKU está disponible', () => {
      let existe: boolean | undefined;
      servicio.verificarSku('MED-9999').subscribe((r) => (existe = r));

      http.expectOne(`${url}?sku=MED-9999`).flush([]);
      expect(existe).toBeFalse();
    });
  });

  describe('crearProducto', () => {
    const { id, stockActual, activo, ...datos } = paracetamol;
    const nuevo: ProductoInput = datos;

    it('ante un error 500 emite un mensaje controlado y completa el flujo', () => {
      let resultado: Resultado<Producto> | undefined;
      const alFallar = jasmine.createSpy('error');
      const alCompletar = jasmine.createSpy('complete');
      servicio.crearProducto(nuevo).subscribe({
        next: (r) => (resultado = r),
        error: alFallar,
        complete: alCompletar,
      });

      const peticion = http.expectOne(url);
      expect(peticion.request.method).toBe('POST');
      peticion.flush('fallo', { status: 500, statusText: 'Internal Server Error' });

      expect(resultado).toEqual({
        ok: false,
        mensaje: 'El servidor no pudo completar la operación (error 500)',
      });
      expect(alFallar).not.toHaveBeenCalled();
      expect(alCompletar).toHaveBeenCalled();
    });

    it('cuando la API rechaza una regla, muestra el mensaje de la API', () => {
      let resultado: Resultado<Producto> | undefined;
      servicio.crearProducto(nuevo).subscribe((r) => (resultado = r));

      http
        .expectOne(url)
        .flush({ mensaje: 'El SKU MED-4821 ya está registrado' }, { status: 409, statusText: 'Conflict' });
      expect(resultado).toEqual({ ok: false, mensaje: 'El SKU MED-4821 ya está registrado' });
    });
  });

  it('actualizarProducto envía un PUT al id indicado', () => {
    const { id, stockActual, activo, ...datos } = paracetamol;
    let resultado: Resultado<Producto> | undefined;
    servicio.actualizarProducto('101', { ...datos, precioVenta: 8.5 }).subscribe((r) => (resultado = r));

    const peticion = http.expectOne(`${url}/101`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body.precioVenta).toBe(8.5);
    peticion.flush({ ...paracetamol, precioVenta: 8.5 });
    expect(resultado?.ok).toBeTrue();
  });
});
