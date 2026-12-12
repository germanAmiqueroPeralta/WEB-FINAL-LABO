import { Component, inject, signal } from '@angular/core';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { filter, switchMap } from 'rxjs';
import { confirmar } from '../core/confirmar';
import { InventarioService, type Proveedor } from '../core/inventario.service';
import { mensajeDeError } from '../core/resultado';

@Component({
  imports: [
    ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTableModule,
  ],
  template: `
    <div class="encabezado"><div><h1>Proveedores</h1><p>Empresas que abastecen a la farmacia</p></div></div>

    <form [formGroup]="form" #directiva="ngForm" (ngSubmit)="guardar(directiva)" novalidate>
      <mat-form-field appearance="outline">
        <mat-label>RUC</mat-label><input matInput formControlName="ruc" maxlength="11" />
        <mat-error>El RUC tiene 11 dígitos y empieza en 10 o 20</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Razón social</mat-label><input matInput formControlName="nombre" />
        <mat-error>Escriba al menos 4 caracteres</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Correo</mat-label><input matInput type="email" formControlName="contacto" />
        <mat-error>Ingrese un correo válido</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Teléfono</mat-label><input matInput formControlName="telefono" />
        <mat-error>Ingrese el teléfono</mat-error>
      </mat-form-field>
      <button matButton="filled" type="submit">{{ editando() ? 'Guardar' : 'Agregar' }}</button>
      @if (editando()) { <button matButton type="button" (click)="limpiar(directiva)">Cancelar</button> }
    </form>

    <div class="panel">
      <table mat-table [dataSource]="lista()">
        <ng-container matColumnDef="ruc"><th mat-header-cell *matHeaderCellDef>RUC</th><td mat-cell *matCellDef="let p">{{ p.ruc }}</td></ng-container>
        <ng-container matColumnDef="nombre"><th mat-header-cell *matHeaderCellDef>Razón social</th><td mat-cell *matCellDef="let p">{{ p.nombre }}</td></ng-container>
        <ng-container matColumnDef="contacto"><th mat-header-cell *matHeaderCellDef>Correo</th><td mat-cell *matCellDef="let p">{{ p.contacto }}</td></ng-container>
        <ng-container matColumnDef="telefono"><th mat-header-cell *matHeaderCellDef>Teléfono</th><td mat-cell *matCellDef="let p">{{ p.telefono }}</td></ng-container>
        <ng-container matColumnDef="acciones">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let p" class="num">
            <button matIconButton [attr.aria-label]="'Editar ' + p.nombre" (click)="editar(p)"><mat-icon>edit</mat-icon></button>
            <button matIconButton [attr.aria-label]="'Eliminar ' + p.nombre" (click)="eliminar(p)"><mat-icon>delete</mat-icon></button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columnas"></tr>
        <tr mat-row *matRowDef="let fila; columns: columnas"></tr>
        <tr *matNoDataRow><td class="vacio" colspan="5">{{ error() || 'No hay proveedores registrados.' }}</td></tr>
      </table>
    </div>
  `,
  styles: `form { display: flex; flex-wrap: wrap; gap: 12px; align-items: baseline; } mat-form-field { flex: 1 1 200px; }`,
})
export class Proveedores {
  private readonly servicio = inject(InventarioService);
  private readonly dialog = inject(MatDialog);
  private readonly aviso = inject(MatSnackBar);
  protected readonly columnas = ['ruc', 'nombre', 'contacto', 'telefono', 'acciones'];
  protected readonly lista = signal<Proveedor[]>([]);
  protected readonly error = signal('');
  protected readonly editando = signal<string | undefined>(undefined);

  protected readonly form = inject(NonNullableFormBuilder).group({
    ruc: ['', [Validators.required, Validators.pattern(/^(10|20)\d{9}$/)]],
    nombre: ['', [Validators.required, Validators.minLength(4)]],
    contacto: ['', [Validators.required, Validators.email]],
    telefono: ['', Validators.required],
  });

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    this.servicio.proveedores().subscribe({
      next: (l) => this.lista.set(l),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected editar(p: Proveedor): void {
    this.editando.set(p.id);
    this.form.patchValue(p);
  }

  protected limpiar(directiva: FormGroupDirective): void {
    this.editando.set(undefined);
    directiva.resetForm();
  }

  protected guardar(directiva: FormGroupDirective): void {
    if (this.form.invalid) return;
    this.servicio.guardarProveedor(this.form.getRawValue(), this.editando()).subscribe((r) => {
      this.avisar(r.ok ? 'Proveedor guardado' : r.mensaje);
      if (!r.ok) return;
      this.limpiar(directiva);
      this.cargar();
    });
  }

  protected eliminar(p: Proveedor): void {
    confirmar(this.dialog, { titulo: 'Eliminar proveedor', mensaje: `Se eliminará ${p.nombre}.`, aceptar: 'Eliminar' })
      .pipe(filter(Boolean), switchMap(() => this.servicio.eliminarProveedor(p.id)))
      .subscribe((r) => {
        this.avisar(r.ok ? 'Proveedor eliminado' : r.mensaje);
        if (r.ok) this.cargar();
      });
  }

  private avisar(texto: string): void {
    this.aviso.open(texto, 'Cerrar', { duration: 4000 });
  }
}
