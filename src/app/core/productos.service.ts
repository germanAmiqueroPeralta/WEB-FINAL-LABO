import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Producto, ProductoInput } from '@farmastock/shared';
import { Observable, map } from 'rxjs';
import { API_URL } from './api-url';
import { Resultado, aResultado } from './resultado';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/productos`;

  /** Una sola consulta con los tres filtros. Los que van vacíos no se envían. */
  buscarProductos(termino: string, categoria: string, soloCriticos: boolean): Observable<Producto[]> {
    let params = new HttpParams();
    if (termino.trim()) params = params.set('q', termino.trim());
    if (categoria) params = params.set('categoria', categoria);
    if (soloCriticos) params = params.set('soloCriticos', true);
    return this.http.get<Producto[]>(this.url, { params });
  }

  /** true si el SKU ya está registrado, false si está disponible. */
  verificarSku(sku: string): Observable<boolean> {
    return this.http
      .get<Producto[]>(this.url, { params: { sku } })
      .pipe(map((encontrados) => encontrados.length > 0));
  }

  /** Igual que verificarSku, pero sin contar el producto que se está editando. */
  verificarCodigoBarras(codigoBarras: string, idActual?: string): Observable<boolean> {
    return this.http
      .get<Producto[]>(this.url, { params: { codigoBarras } })
      .pipe(map((encontrados) => encontrados.some((p) => p.id !== idActual)));
  }

  crearProducto(data: ProductoInput): Observable<Resultado<Producto>> {
    return aResultado(this.http.post<Producto>(this.url, data));
  }

  actualizarProducto(id: string, data: ProductoInput): Observable<Resultado<Producto>> {
    return aResultado(this.http.put<Producto>(`${this.url}/${id}`, data));
  }

  /** La API decide: con historial lo marca descontinuado, sin historial lo borra. */
  retirarProducto(id: string): Observable<Resultado<{ resultado: 'descontinuado' | 'eliminado' }>> {
    return aResultado(
      this.http.delete<{ resultado: 'descontinuado' | 'eliminado' }>(`${this.url}/${id}`),
    );
  }
}
