import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { NEVER, Subject, of } from 'rxjs';
import { ProductoDialog } from './producto-dialog';

describe('ProductoDialog', () => {
  let fixture: ComponentFixture<ProductoDialog>;
  let http: HttpTestingController;
  let clicAfuera: Subject<void>;
  let cerrar: jasmine.Spy;
  let abrirConfirmacion: jasmine.Spy;
  // Los miembros son protected para la plantilla; la prueba los lee sin tipo.
  let c: any;

  const crear = (producto: unknown = null) => {
    clicAfuera = new Subject();
    cerrar = jasmine.createSpy('close');
    abrirConfirmacion = jasmine.createSpy('open').and.returnValue({ afterClosed: () => of(false) });
    TestBed.configureTestingModule({
      imports: [ProductoDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: producto },
        { provide: MatDialogRef, useValue: { backdropClick: () => clicAfuera, keydownEvents: () => NEVER, close: cerrar } },
      ],
    }).overrideProvider(MatDialog, { useValue: { open: abrirConfirmacion } });
    fixture = TestBed.createComponent(ProductoDialog);
    http = TestBed.inject(HttpTestingController);
    c = fixture.componentInstance;
  };

  it('consulta el SKU una sola vez, 350 ms después de la última tecla', fakeAsync(() => {
    crear();
    c.id.sku.setValue('MED-4820');
    tick(200);
    c.id.sku.setValue('MED-4821');
    tick(349);
    http.expectNone((r) => r.params.has('sku'));
    tick(1);
    http.expectOne((r) => r.params.get('sku') === 'MED-4821').flush([{ id: '101' }]);
    expect(c.id.sku.getError('regla')).toBe('Este SKU ya está registrado');
  }));

  it('no consulta la API si el SKU tiene mal el formato', fakeAsync(() => {
    crear();
    c.id.sku.setValue('med-48');
    tick(1000);
    http.expectNone((r) => r.params.has('sku'));
    expect(c.id.sku.invalid).toBeTrue();
  }));

  it('marca error en el grupo si el precio no supera al costo', () => {
    crear();
    c.precios.setValue({ costoCompra: 10, precioVenta: 10 });
    expect(c.precios.hasError('precioNoRentable')).toBeTrue();
    c.precios.setValue({ costoCompra: 10, precioVenta: 10.5 });
    expect(c.precios.valid).toBeTrue();
  });

  it('la fecha de vencimiento solo es obligatoria si es perecedero', () => {
    crear();
    const fecha = c.inv.fechaVencimiento;
    expect(fecha.disabled).toBeTrue();

    c.inv.esPerecedero.setValue(true);
    expect(fecha.hasError('required')).toBeTrue();
    fecha.setValue('2027-08-15');
    expect(fecha.valid).toBeTrue();

    c.inv.esPerecedero.setValue(false);
    expect(fecha.value).toBeNull();
    expect(fecha.disabled).toBeTrue();
  });

  it('en edición precarga los datos y bloquea el SKU', () => {
    crear({
      id: '101', sku: 'MED-4821', codigoBarras: '7750000102107', nombre: 'Paracetamol', categoria: 'Analgésicos', proveedorId: '1',
      costoCompra: 4.5, precioVenta: 8, stockActual: 12, stockMinimo: 20, esPerecedero: true, fechaVencimiento: '2027-08-15', activo: true,
    });
    expect(c.titulo).toBe('Editar Producto');
    expect(c.id.sku.disabled).toBeTrue();
    expect(c.id.sku.value).toBe('MED-4821');
    expect(c.inv.fechaVencimiento.value).toBe('2027-08-15');
  });

  it('pide confirmación al cerrar solo si hay cambios', () => {
    crear();
    c.form.markAsDirty();
    clicAfuera.next();
    expect(abrirConfirmacion).toHaveBeenCalled();
    expect(cerrar).not.toHaveBeenCalled();

    c.form.markAsPristine();
    clicAfuera.next();
    expect(cerrar).toHaveBeenCalled();
  });
});
