import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CATEGORIAS, estadoStock, type Producto } from '@farmastock/shared';
import {
  BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged,
  filter, map, of, startWith, switchMap, tap,
} from 'rxjs';
import { confirmar } from '../core/confirmar';
import { ProductosService } from '../core/productos.service';
import { mensajeDeError } from '../core/resultado';
import { ProductoDialog } from './producto-dialog';

@Component({
  selector: 'app-listado-productos',
  imports: [
    CurrencyPipe, DatePipe, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatPaginatorModule, MatProgressBarModule, MatSelectModule, MatSlideToggleModule,
    MatTableModule, MatTooltipModule,
  ],
  templateUrl: './listado.html',
  styleUrl: './listado.scss',
})
export class ListadoProductos implements OnInit {
  private readonly servicio = inject(ProductosService);
  private readonly dialog = inject(MatDialog);
  private readonly aviso = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginador = viewChild.required(MatPaginator);

  protected readonly categorias = CATEGORIAS;
  protected readonly columnas = ['sku', 'nombre', 'categoria', 'costo', 'precio', 'stock', 'estado', 'vence', 'acciones'];
  protected readonly estado = estadoStock;

  protected readonly buscador = new FormControl('', { nonNullable: true });
  protected readonly categoria = new FormControl('', { nonNullable: true });
  protected readonly soloCriticos = new FormControl(false, { nonNullable: true });
  private readonly recargar$ = new BehaviorSubject<void>(undefined);

  protected readonly tabla = new MatTableDataSource<Producto>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.tabla.paginator = this.paginador();

    // Solo el texto espera 350 ms; la categoría y el interruptor responden al instante.
    const termino$ = this.buscador.valueChanges.pipe(
      debounceTime(350),
      map((t) => t.trim()),
      startWith(''),
      distinctUntilChanged(),
    );
    const categoria$ = this.categoria.valueChanges.pipe(startWith(this.categoria.value));
    const criticos$ = this.soloCriticos.valueChanges.pipe(startWith(this.soloCriticos.value));

    combineLatest([termino$, categoria$, criticos$, this.recargar$])
      .pipe(
        tap(() => this.cargando.set(true)),
        // switchMap cancela la petición en vuelo si llega un filtro nuevo.
        switchMap(([termino, categoria, criticos]) =>
          this.servicio.buscarProductos(termino, categoria, criticos).pipe(
            tap(() => this.error.set('')),
            // El catchError va adentro: afuera, un solo error dejaría muerto el buscador.
            catchError((e) => {
              this.error.set(mensajeDeError(e));
              return of<Producto[]>([]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((productos) => {
        this.tabla.data = productos;
        this.cargando.set(false);
      });
  }

  protected recargar(): void {
    this.recargar$.next();
  }

  /** Sin producto abre el modal en modo creación; con producto, en modo edición. */
  protected abrirFormulario(producto?: Producto): void {
    this.dialog
      .open(ProductoDialog, { data: producto ?? null, width: '720px', maxWidth: '95vw', disableClose: true })
      .afterClosed()
      .pipe(filter((guardado): guardado is Producto => !!guardado))
      .subscribe((guardado) => {
        this.avisar(producto ? `${guardado.sku} actualizado` : `${guardado.sku} registrado`);
        this.recargar();
      });
  }

  protected retirar(producto: Producto): void {
    confirmar(this.dialog, {
      titulo: `Retirar ${producto.sku}`,
      mensaje: `${producto.nombre} dejará de aparecer en el catálogo. Si tiene movimientos, se conserva como descontinuado.`,
      aceptar: 'Retirar',
    })
      .pipe(filter(Boolean), switchMap(() => this.servicio.retirarProducto(producto.id)))
      .subscribe((r) => {
        this.avisar(r.ok ? `${producto.sku} quedó ${r.data.resultado}` : r.mensaje);
        if (r.ok) this.recargar();
      });
  }

  private avisar(texto: string): void {
    this.aviso.open(texto, 'Cerrar', { duration: 4000 });
  }
}
