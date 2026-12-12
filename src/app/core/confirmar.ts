import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';

interface DatosConfirmar {
  titulo: string;
  mensaje: string;
  aceptar: string;
  cancelar?: string;
}

@Component({
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ datos.titulo }}</h2>
    <mat-dialog-content>{{ datos.mensaje }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton [mat-dialog-close]="false">{{ datos.cancelar ?? 'Cancelar' }}</button>
      <button matButton="filled" [mat-dialog-close]="true">{{ datos.aceptar }}</button>
    </mat-dialog-actions>
  `,
})
export class Confirmar {
  protected readonly datos = inject<DatosConfirmar>(MAT_DIALOG_DATA);
}

export const confirmar = (dialog: MatDialog, datos: DatosConfirmar): Observable<boolean> =>
  dialog
    .open(Confirmar, { data: datos, width: '400px' })
    .afterClosed()
    .pipe(map((r) => r === true));
