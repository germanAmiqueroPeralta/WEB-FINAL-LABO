import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { calcularStock, type Movimiento, type Producto } from '@farmastock/shared';
import { filter, forkJoin, switchMap } from 'rxjs';
import { confirmar } from '../core/confirmar';
import { InventarioService } from '../core/inventario.service';
import { mensajeDeError } from '../core/resultado';
import { MovimientoDialog } from './movimiento-dialog';

@Component({
  imports: [
    DatePipe, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule, MatTableModule,
  ],
  template: `
    <div class="encabezado">
      <div>
        <h1>Kardex</h1>
        <p>Los movimientos confirmados no se editan ni se borran; los errores se corrigen con un ajuste inverso</p>
      </div>
      <button matButton="filled" (click)="nuevo()"><mat-icon>add</mat-icon> Registrar movimiento</button>
    </div>

    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filtro">
      <mat-label>Producto</mat-label>
      <mat-select [formControl]="producto">
        <mat-option value="">Todos (últimos 50)</mat-option>
        @for (p of productos(); track p.id) {
          <mat-option [value]="p.id">{{ p.sku }} · {{ p.nombre }}</mat-option>
        }
      </mat-select>
    </mat-form-field>
    @if (resumen(); as r) {
      <p class="resumen">Entradas {{ r.entradas }} − salidas {{ r.salidas }} = <strong>{{ r.stock }} en stock</strong></p>
    }

    <div class="panel">
      <table mat-table [dataSource]="visibles()">
        <ng-container matColumnDef="id">
          <th mat-header-cell *matHeaderCellDef>N.º</th>
          <td mat-cell *matCellDef="let m">{{ m.id }}</td>
        </ng-container>
        <ng-container matColumnDef="fecha">
          <th mat-header-cell *matHeaderCellDef>Fecha</th>
          <td mat-cell *matCellDef="let m">{{ m.fecha | date: 'dd/MM/yyyy HH:mm' }}</td>
        </ng-container>
        <ng-container matColumnDef="producto">
          <th mat-header-cell *matHeaderCellDef>Producto</th>
          <td mat-cell *matCellDef="let m">{{ nombre(m.productoId) }}</td>
        </ng-container>
        <ng-container matColumnDef="tipo">
          <th mat-header-cell *matHeaderCellDef>Tipo</th>
          <td mat-cell *matCellDef="let m"><span class="badge neutro">{{ m.tipo }}</span></td>
        </ng-container>
        <ng-container matColumnDef="delta">
          <th mat-header-cell *matHeaderCellDef class="num">Cantidad</th>
          <td mat-cell *matCellDef="let m" class="num">{{ m.delta > 0 ? '+' : '' }}{{ m.delta }}</td>
        </ng-container>
        <ng-container matColumnDef="detalle">
          <th mat-header-cell *matHeaderCellDef>Detalle</th>
          <td mat-cell *matCellDef="let m">
            {{ m.motivo || 'Sin detalle' }}
            <div class="tenue">{{ m.lote ? 'Lote ' + m.lote + ' · ' : '' }}{{ m.rol }}</div>
          </td>
        </ng-container>
        <ng-container matColumnDef="acciones">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let m" class="num">
            @if (anulados().has(m.id)) {
              <span class="tenue">Revertido</span>
            } @else if (!m.anulaA) {
              <button matButton (click)="revertir(m)">Ajuste inverso</button>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columnas"></tr>
        <tr mat-row *matRowDef="let fila; columns: columnas"></tr>
        <tr *matNoDataRow>
          <td class="vacio" [attr.colspan]="columnas.length">{{ error() || 'No hay movimientos registrados.' }}</td>
        </tr>
      </table>
    </div>
  `,
  styles: `
    .filtro { width: 460px; max-width: 100%; margin-bottom: 12px; }
    .resumen { margin: 0 0 12px; }
  `,
})
export class Kardex {
  private readonly servicio = inject(InventarioService);
  private readonly dialog = inject(MatDialog);
  private readonly aviso = inject(MatSnackBar);

  protected readonly columnas = ['id', 'fecha', 'producto', 'tipo', 'delta', 'detalle', 'acciones'];
  protected readonly producto = new FormControl('', { nonNullable: true });
  private readonly elegido = toSignal(this.producto.valueChanges, { initialValue: '' });
  protected readonly productos = signal<Producto[]>([]);
  private readonly movimientos = signal<Movimiento[]>([]);
  protected readonly error = signal('');

  protected readonly visibles = computed(() => {
    const id = this.elegido();
    return id ? this.movimientos().filter((m) => m.productoId === id) : this.movimientos().slice(0, 50);
  });
  protected readonly anulados = computed(() => new Set(this.movimientos().map((m) => m.anulaA)));
  private readonly nombres = computed(() => new Map(this.productos().map((p) => [p.id, `${p.sku} · ${p.nombre}`])));
  protected readonly resumen = computed(() => {
    const id = this.elegido();
    if (!id) return null;
    const suyos = this.visibles();
    const sumar = (signo: 1 | -1) =>
      suyos.filter((m) => m.delta * signo > 0).reduce((s, m) => s + Math.abs(m.delta), 0);
    return { entradas: sumar(1), salidas: sumar(-1), stock: calcularStock(suyos, id) };
  });

  constructor() {
    this.cargar();
  }

  protected nombre = (id: string) => this.nombres().get(id) ?? `Producto ${id}`;

  private cargar(): void {
    forkJoin([this.servicio.todosLosProductos(), this.servicio.movimientos()]).subscribe({
      next: ([productos, movimientos]) => {
        this.productos.set(productos);
        this.movimientos.set(movimientos);
        this.error.set('');
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected nuevo(): void {
    this.dialog
      .open(MovimientoDialog, {
        data: { productos: this.productos().filter((p) => p.activo), productoId: this.producto.value },
        width: '520px',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.aviso.open('Movimiento registrado', 'Cerrar', { duration: 4000 });
        this.cargar();
      });
  }

  protected revertir(m: Movimiento): void {
    confirmar(this.dialog, {
      titulo: `Revertir movimiento ${m.id}`,
      mensaje: `Se registrará un ajuste de ${m.delta > 0 ? '' : '+'}${-m.delta} unidades. El movimiento original se conserva.`,
      aceptar: 'Crear ajuste inverso',
    })
      .pipe(filter(Boolean), switchMap(() => this.servicio.revertir(m.id)))
      .subscribe((r) => {
        this.aviso.open(r.ok ? `Ajuste inverso N.º ${r.data.id} registrado` : r.mensaje, 'Cerrar', { duration: 5000 });
        if (r.ok) this.cargar();
      });
  }
}
