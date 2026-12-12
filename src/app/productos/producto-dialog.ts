import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { CATEGORIAS, camposProducto, type Producto, type ProductoInput } from '@farmastock/shared';
import { filter, merge } from 'rxjs';
import { confirmar } from '../core/confirmar';
import { InventarioService } from '../core/inventario.service';
import { ProductosService } from '../core/productos.service';
import { ErrorDeGrupo, campoZod, codigoDisponible, precioMayorQueCosto } from '../core/validadores';

@Component({
  imports: [
    ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule,
    MatProgressSpinnerModule, MatSelectModule, MatSlideToggleModule,
  ],
  templateUrl: './producto-dialog.html',
  styleUrl: './producto-dialog.scss',
})
export class ProductoDialog {
  private readonly ref = inject<MatDialogRef<ProductoDialog, Producto>>(MatDialogRef);
  private readonly dialog = inject(MatDialog);
  private readonly servicio = inject(ProductosService);
  private readonly fb = inject(NonNullableFormBuilder);

  /** null = creación; con datos = edición. */
  protected readonly producto = inject<Producto | null>(MAT_DIALOG_DATA);
  protected readonly titulo = this.producto ? 'Editar Producto' : 'Nuevo Producto';
  protected readonly textoBoton = this.producto ? 'Guardar Cambios' : 'Guardar Producto';

  protected readonly categorias = CATEGORIAS;
  protected readonly proveedores = toSignal(inject(InventarioService).proveedores(), { initialValue: [] });
  protected readonly errorDeGrupo = new ErrorDeGrupo();
  protected readonly guardando = signal(false);
  protected readonly errorApi = signal('');

  protected readonly form = this.fb.group({
    identificacion: this.fb.group({
      sku: ['', [campoZod(camposProducto.sku)],
        [codigoDisponible((c) => this.servicio.verificarSku(c), 'Este SKU ya está registrado')]],
      codigoBarras: ['', [campoZod(camposProducto.codigoBarras)],
        [codigoDisponible((c) => this.servicio.verificarCodigoBarras(c, this.producto?.id),
          'Este código de barras ya pertenece a otro producto')]],
      nombre: ['', campoZod(camposProducto.nombre)],
      categoria: ['', campoZod(camposProducto.categoria)],
      proveedorId: ['', campoZod(camposProducto.proveedorId)],
    }),
    precios: this.fb.group(
      {
        costoCompra: [null as number | null, campoZod(camposProducto.costoCompra)],
        precioVenta: [null as number | null, campoZod(camposProducto.precioVenta)],
      },
      { validators: precioMayorQueCosto },
    ),
    inventario: this.fb.group({
      stockMinimo: [null as number | null, campoZod(camposProducto.stockMinimo)],
      esPerecedero: [false],
      fechaVencimiento: [{ value: null as string | null, disabled: true }],
    }),
  });

  protected readonly id = this.form.controls.identificacion.controls;
  protected readonly precios = this.form.controls.precios;
  protected readonly inv = this.form.controls.inventario.controls;

  constructor() {
    this.inv.esPerecedero.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((si) => this.alternarVencimiento(si));

    if (this.producto) {
      const p = this.producto;
      // Al precargar, esPerecedero emite valueChanges y deja lista la fecha.
      this.form.patchValue({ identificacion: p, precios: p, inventario: p });
      this.id.sku.disable();
    }

    // El diálogo se abre con disableClose: clic afuera y Escape pasan por aquí.
    merge(
      this.ref.backdropClick(),
      this.ref.keydownEvents().pipe(filter((e) => e.key === 'Escape')),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.intentarCerrar());
  }

  private alternarVencimiento(esPerecedero: boolean): void {
    const fecha = this.inv.fechaVencimiento;
    if (esPerecedero) {
      fecha.setValidators([Validators.required, campoZod(camposProducto.fechaVencimiento)]);
      fecha.enable();
    } else {
      fecha.clearValidators();
      fecha.reset(null);
      fecha.disable();
    }
    fecha.updateValueAndValidity();
  }

  protected ayudaSku(): string {
    const sku = this.id.sku;
    if (this.producto) return 'El SKU no se puede modificar';
    if (sku.pending) return 'Consultando si está disponible…';
    return sku.valid ? 'SKU disponible' : 'Tres letras, guion y cuatro dígitos';
  }

  protected intentarCerrar(): void {
    if (!this.form.dirty) {
      this.ref.close();
      return;
    }
    confirmar(this.dialog, {
      titulo: '¿Descartar los cambios?',
      mensaje: 'Hay datos sin guardar en el formulario y se van a perder.',
      aceptar: 'Descartar',
      cancelar: 'Seguir editando',
    })
      .pipe(filter(Boolean))
      .subscribe(() => this.ref.close());
  }

  protected guardar(): void {
    this.form.markAllAsTouched();
    if (!this.form.valid || this.guardando()) return;

    const { identificacion, precios, inventario } = this.form.getRawValue();
    const datos = { ...identificacion, ...precios, ...inventario } as ProductoInput;

    this.guardando.set(true);
    this.errorApi.set('');
    const peticion = this.producto
      ? this.servicio.actualizarProducto(this.producto.id, datos)
      : this.servicio.crearProducto(datos);
    peticion.subscribe((r) => {
      this.guardando.set(false);
      if (r.ok) this.ref.close(r.data);
      else this.errorApi.set(r.mensaje);
    });
  }
}
