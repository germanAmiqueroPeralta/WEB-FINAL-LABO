import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  template: `
    <header>
      <span class="marca"><mat-icon>local_pharmacy</mat-icon> FarmaStock</span>
      <nav>
        @for (e of enlaces; track e.ruta) {
          <a [routerLink]="e.ruta" routerLinkActive="activo">{{ e.texto }}</a>
        }
      </nav>
      <span class="rol"><mat-icon>person</mat-icon> Supervisor</span>
    </header>
    <main class="pagina"><router-outlet /></main>
  `,
  styles: `
    header {
      display: flex; align-items: center; gap: 32px;
      padding: 0 24px; height: 56px;
      background: #0b4f5c; color: #fff;
    }
    .marca, .rol { display: flex; align-items: center; gap: 8px; }
    .marca { font-size: 18px; font-weight: 500; }
    .rol { font-size: 14px; }
    nav { display: flex; gap: 4px; flex: 1; height: 100%; }
    nav a {
      display: flex; align-items: center; padding: 0 14px;
      color: #cfe3e7; text-decoration: none; font-size: 14px;
      border-bottom: 3px solid transparent; border-top: 3px solid transparent;
    }
    nav a:hover { color: #fff; }
    nav a.activo { color: #fff; border-bottom-color: #7fd6c2; }
  `,
})
export class App {
  protected readonly enlaces = [
    { ruta: '/productos', texto: 'Catálogo' },
    { ruta: '/kardex', texto: 'Kardex' },
    { ruta: '/ajustes', texto: 'Ajustes' },
    { ruta: '/proveedores', texto: 'Proveedores' },
    { ruta: '/reportes', texto: 'Reportes' },
  ];
}
