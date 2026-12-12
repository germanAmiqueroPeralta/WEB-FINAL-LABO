import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Ajuste, Movimiento, MovimientoInput, Producto } from '@farmastock/shared';
import { API_URL } from './api-url';
import { aResultado } from './resultado';

export interface Proveedor {
  id: string;
  ruc: string;
  nombre: string;
  contacto: string;
  telefono: string;
}

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);

  /** Incluye los descontinuados: el kardex y los reportes los siguen nombrando. */
  todosLosProductos = () => this.http.get<Producto[]>(`${API_URL}/productos`, { params: { inactivos: true } });

  movimientos = () => this.http.get<Movimiento[]>(`${API_URL}/movimientos`);
  registrarMovimiento = (m: MovimientoInput) =>
    aResultado(this.http.post<Movimiento>(`${API_URL}/movimientos`, m));
  revertir = (id: string) =>
    aResultado(this.http.post<Movimiento>(`${API_URL}/movimientos/${id}/reversa`, {}));

  ajustes = () => this.http.get<Ajuste[]>(`${API_URL}/ajustes`);
  resolverAjuste = (id: string, decision: 'aprobar' | 'rechazar') =>
    aResultado(this.http.post<Ajuste>(`${API_URL}/ajustes/${id}/${decision}`, {}));

  proveedores = () => this.http.get<Proveedor[]>(`${API_URL}/proveedores`);
  guardarProveedor = (p: Omit<Proveedor, 'id'>, id?: string) =>
    aResultado(
      id
        ? this.http.put<Proveedor>(`${API_URL}/proveedores/${id}`, p)
        : this.http.post<Proveedor>(`${API_URL}/proveedores`, p),
    );
  eliminarProveedor = (id: string) => aResultado(this.http.delete(`${API_URL}/proveedores/${id}`));
}
