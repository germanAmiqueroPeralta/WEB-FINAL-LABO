import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'productos' },
  {
    path: 'productos',
    loadComponent: () => import('./productos/listado').then((m) => m.ListadoProductos),
  },
  {
    path: 'kardex',
    loadComponent: () => import('./movimientos/kardex').then((m) => m.Kardex),
  },
  {
    path: 'ajustes',
    loadComponent: () => import('./ajustes/ajustes').then((m) => m.Ajustes),
  },
  {
    path: 'proveedores',
    loadComponent: () => import('./proveedores/proveedores').then((m) => m.Proveedores),
  },
  {
    path: 'reportes',
    loadComponent: () => import('./reportes/reportes').then((m) => m.Reportes),
  },
  { path: '**', redirectTo: 'productos' },
];
