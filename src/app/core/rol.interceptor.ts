import { HttpInterceptorFn } from '@angular/common/http';

// La web es el puesto del supervisor; la app móvil manda "operador".
export const rolInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'X-Rol': 'supervisor' } }));
