import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import type { Ajuste, Producto } from '@farmastock/shared';
import { forkJoin } from 'rxjs';
import { InventarioService } from '../core/inventario.service';
import { mensajeDeError } from '../core/resultado';

@Component({
  imports: [DatePipe, MatButtonModule, MatTableModule],
  template: `
    <div class="encabezado">
      <div>
        <h1>Ajustes por conteo físico</h1>
        <p>Los envía el operador desde el móvil. El stock cambia recién cuando se aprueban</p>
      </div>
    </div>
    <div class="panel">
      <table mat-table [dataSource]="ajustes()">
        <ng-container matColumnDef="fecha">
          <th mat-header-cell *matHeaderCellDef>Fecha</th>
          <td mat-cell *matCellDef="let a">{{ a.fecha | date: 'dd/MM/yyyy HH:mm' }}</td>
        </ng-container>
        <ng-container matColumnDef="producto">
          <th mat-header-cell *matHeaderCellDef>Producto</th>
          <td mat-cell *matCellDef="let a">{{ nombres().get(a.productoId) }}<div class="tenue">{{ a.motivo }}</div></td>
        </ng-container>
        <ng-container matColumnDef="sistema">
          <th mat-header-cell *matHeaderCellDef class="num">Sistema</th>
          <td mat-cell *matCellDef="let a" class="num">{{ a.stockSistema }}</td>
        </ng-container>
        <ng-container matColumnDef="contado">
          <th mat-header-cell *matHeaderCellDef class="num">Contado</th>
          <td mat-cell *matCellDef="let a" class="num">{{ a.cantidadContada }}</td>
        </ng-container>
        <ng-container matColumnDef="diferencia">
          <th mat-header-cell *matHeaderCellDef class="num">Diferencia</th>
          <td mat-cell *matCellDef="let a" class="num">{{ a.cantidadContada - a.stockSistema }}</td>
        </ng-container>
        <ng-container matColumnDef="acciones">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let a" class="num">
            @if (a.estado === 'PENDIENTE') {
              <button matButton (click)="resolver(a, 'rechazar')">Rechazar</button>
              <button matButton="tonal" (click)="resolver(a, 'aprobar')">Aprobar</button>
            } @else {
              <span class="badge" [class.normal]="a.estado === 'APROBADO'" [class.neutro]="a.estado === 'RECHAZADO'">{{ a.estado }}</span>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columnas"></tr>
        <tr mat-row *matRowDef="let fila; columns: columnas"></tr>
        <tr *matNoDataRow><td class="vacio" colspan="6">{{ error() || 'No hay ajustes por revisar.' }}</td></tr>
      </table>
    </div>
  `,
})
export class Ajustes {
  private readonly servicio = inject(InventarioService);
  private readonly aviso = inject(MatSnackBar);
  protected readonly columnas = ['fecha', 'producto', 'sistema', 'contado', 'diferencia', 'acciones'];
  protected readonly ajustes = signal<Ajuste[]>([]);
  protected readonly error = signal('');
  private readonly productos = signal<Producto[]>([]);
  protected readonly nombres = computed(() => new Map(this.productos().map((p) => [p.id, `${p.sku} · ${p.nombre}`])));

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    forkJoin([this.servicio.ajustes(), this.servicio.todosLosProductos()]).subscribe({
      next: ([ajustes, productos]) => {
        this.productos.set(productos);
        this.ajustes.set([...ajustes].reverse());
        this.error.set('');
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected resolver(a: Ajuste, decision: 'aprobar' | 'rechazar'): void {
    this.servicio.resolverAjuste(a.id, decision).subscribe((r) => {
      this.aviso.open(r.ok ? `Ajuste ${r.data.estado.toLowerCase()}` : r.mensaje, 'Cerrar', { duration: 4000 });
      this.cargar();
    });
  }
}
