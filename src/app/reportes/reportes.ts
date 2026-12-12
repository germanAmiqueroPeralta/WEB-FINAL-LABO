import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { CATEGORIAS, estadoStock, type Producto } from '@farmastock/shared';
import { ProductosService } from '../core/productos.service';
import { mensajeDeError } from '../core/resultado';

@Component({
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="encabezado">
      <div><h1>Reportes</h1><p>Valor del inventario según el stock calculado desde el kardex</p></div>
    </div>
    @if (error()) { <p class="vacio">{{ error() }}</p> }
    <div class="totales">
      <div class="panel"><span>Valor al costo</span><strong>{{ total().costo | currency: 'PEN' : 'S/ ' }}</strong></div>
      <div class="panel"><span>Valor a precio de venta</span><strong>{{ total().venta | currency: 'PEN' : 'S/ ' }}</strong></div>
      <div class="panel"><span>Ganancia esperada</span><strong>{{ total().venta - total().costo | currency: 'PEN' : 'S/ ' }}</strong></div>
      <div class="panel"><span>Productos por reponer</span><strong>{{ criticos().length }}</strong></div>
    </div>

    <h2>Por categoría</h2>
    <div class="panel">
      <table>
        <thead><tr><th>Categoría</th><th class="num">Productos</th><th class="num">Unidades</th><th class="num">Al costo</th><th class="num">A la venta</th></tr></thead>
        <tbody>
          @for (c of porCategoria(); track c.nombre) {
            <tr>
              <td>{{ c.nombre }}</td><td class="num">{{ c.productos }}</td><td class="num">{{ c.unidades }}</td>
              <td class="num">{{ c.costo | currency: 'PEN' : 'S/ ' }}</td><td class="num">{{ c.venta | currency: 'PEN' : 'S/ ' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <h2>Próximos a vencer</h2>
    <div class="panel">
      <table>
        <thead><tr><th>SKU</th><th>Producto</th><th>Vence</th><th class="num">Stock</th></tr></thead>
        <tbody>
          @for (p of porVencer(); track p.id) {
            <tr><td>{{ p.sku }}</td><td>{{ p.nombre }}</td><td>{{ p.fechaVencimiento | date: 'dd/MM/yyyy' }}</td><td class="num">{{ p.stockActual }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .totales { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .totales .panel { padding: 16px; display: grid; gap: 6px; }
    .totales span { color: #5b6b71; font-size: 13px; }
    .totales strong { font-size: 22px; font-weight: 500; }
    h2 { font-size: 16px; font-weight: 500; margin: 24px 0 10px; }
    table { border-collapse: collapse; font-size: 14px; }
    th, td { padding: 9px 16px; text-align: left; border-bottom: 1px solid #e6ebed; }
    th { font-weight: 500; }
    tbody tr:last-child td { border-bottom: 0; }
  `,
})
export class Reportes {
  private readonly productos = signal<Producto[]>([]);
  protected readonly error = signal('');

  constructor() {
    inject(ProductosService).buscarProductos('', '', false).subscribe({
      next: (p) => this.productos.set(p),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  private static valorizar(lista: Producto[]) {
    return {
      productos: lista.length,
      unidades: lista.reduce((s, p) => s + p.stockActual, 0),
      costo: lista.reduce((s, p) => s + p.stockActual * p.costoCompra, 0),
      venta: lista.reduce((s, p) => s + p.stockActual * p.precioVenta, 0),
    };
  }

  protected readonly total = computed(() => Reportes.valorizar(this.productos()));
  protected readonly criticos = computed(() => this.productos().filter((p) => estadoStock(p) === 'critico'));
  protected readonly porCategoria = computed(() =>
    CATEGORIAS.map((nombre) => ({
      nombre,
      ...Reportes.valorizar(this.productos().filter((p) => p.categoria === nombre)),
    })).filter((c) => c.productos > 0),
  );
  protected readonly porVencer = computed(() =>
    this.productos()
      .filter((p) => p.fechaVencimiento)
      .sort((a, b) => a.fechaVencimiento!.localeCompare(b.fechaVencimiento!))
      .slice(0, 6),
  );
}
