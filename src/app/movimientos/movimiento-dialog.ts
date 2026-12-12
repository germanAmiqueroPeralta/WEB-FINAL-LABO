import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  TIPOS_MOVIMIENTO, deltaDe, hayStock, movimientoSchema, type Movimiento, type Producto,
} from '@farmastock/shared';
import { InventarioService } from '../core/inventario.service';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Registrar movimiento</h2>
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <mat-dialog-content>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Producto</mat-label>
          <mat-select formControlName="productoId">
            @for (p of datos.productos; track p.id) {
              <mat-option [value]="p.id">{{ p.sku }} · {{ p.nombre }} ({{ p.stockActual }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="tipo">
            @for (t of tipos; track t) { <mat-option [value]="t">{{ t }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Cantidad</mat-label>
          <input matInput type="number" formControlName="cantidad" />
        </mat-form-field>
        @if (form.controls.tipo.value === 'ENTRADA') {
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Lote</mat-label>
            <input matInput formControlName="lote" placeholder="L-MED2701" />
          </mat-form-field>
        }
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Motivo</mat-label>
          <input matInput formControlName="motivo" />
        </mat-form-field>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancelar</button>
        <button matButton="filled" type="submit" [disabled]="guardando()">Confirmar movimiento</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field { width: 100%; margin: 6px 0; }
    .error { margin: 6px 0 0; padding: 10px 14px; border-radius: 6px; background: #fde2e0; color: #a31b14; }
  `,
})
export class MovimientoDialog {
  private readonly servicio = inject(InventarioService);
  private readonly ref = inject<MatDialogRef<MovimientoDialog, Movimiento>>(MatDialogRef);
  protected readonly datos = inject<{ productos: Producto[]; productoId: string }>(MAT_DIALOG_DATA);
  protected readonly tipos = TIPOS_MOVIMIENTO;
  protected readonly error = signal('');
  protected readonly guardando = signal(false);
  private readonly uuid = crypto.randomUUID();

  protected readonly form = inject(NonNullableFormBuilder).group({
    productoId: [this.datos.productoId],
    tipo: ['SALIDA' as string],
    cantidad: [null as number | null],
    lote: [''],
    motivo: [''],
  });

  protected guardar(): void {
    const v = this.form.getRawValue();
    const r = movimientoSchema.safeParse({
      ...v,
      uuid: this.uuid,
      lote: v.tipo === 'ENTRADA' && v.lote ? v.lote.trim().toUpperCase() : null,
      fecha: new Date().toISOString(),
    });
    if (!r.success) return this.error.set(r.error.issues[0].message);

    // Aviso inmediato; la decisión final siempre la toma la API.
    const producto = this.datos.productos.find((p) => p.id === r.data.productoId)!;
    if (!hayStock(producto.stockActual, deltaDe(r.data.tipo, r.data.cantidad)))
      return this.error.set(`Stock insuficiente: quedan ${producto.stockActual} unidades de ${producto.nombre}`);

    this.guardando.set(true);
    this.servicio.registrarMovimiento(r.data).subscribe((res) => {
      this.guardando.set(false);
      if (res.ok) this.ref.close(res.data);
      else this.error.set(res.mensaje);
    });
  }
}
