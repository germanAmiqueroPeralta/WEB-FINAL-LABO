import { StyleSheet } from 'react-native';

export const color = { base: '#0b4f5c', fondo: '#f4f6f7', borde: '#dde4e6', texto: '#1f2a2e', tenue: '#5b6b71', rojo: '#a31b14', verde: '#17632e' };

export const s = StyleSheet.create({
  pantalla: { flex: 1, padding: 16, gap: 12 },
  titulo: { fontSize: 17, fontWeight: '600', color: color.texto },
  tenue: { fontSize: 13, color: color.tenue },
  campo: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#b9c5c9', borderRadius: 8, paddingHorizontal: 12, height: 46, flexShrink: 0, fontSize: 15, color: color.texto },
  tarjeta: { backgroundColor: '#fff', borderWidth: 1, borderColor: color.borde, borderRadius: 8, padding: 12, gap: 3 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  nombre: { fontSize: 15, color: color.texto, flexShrink: 1 },
  boton: { backgroundColor: color.base, borderRadius: 8, height: 46, flexShrink: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  botonTexto: { color: '#fff', fontSize: 15, fontWeight: '600' },
  botonClaro: { borderWidth: 1, borderColor: color.base, borderRadius: 8, height: 46, flexShrink: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  botonClaroTexto: { color: color.base, fontSize: 15, fontWeight: '600' },
  alerta: { backgroundColor: '#fde2e0', borderRadius: 8, padding: 12, gap: 6 },
  alertaTexto: { color: color.rojo, fontSize: 14 },
  aviso: { backgroundColor: '#dff3e4', borderRadius: 8, padding: 12 },
  avisoTexto: { color: color.verde, fontSize: 14 },
});
