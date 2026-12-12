import { Pressable, ScrollView, Text, View } from 'react-native';
import type { MovimientoInput } from '@farmastock/shared';
import { s } from './estilos';
import type { Inventario } from './useInventario';

export function Cola({ inv }: { inv: Inventario }) {
  const describir = (m: MovimientoInput) => {
    const producto = inv.productos.find((p) => p.id === m.productoId);
    return `${m.tipo} de ${m.cantidad} · ${producto?.nombre ?? m.productoId}`;
  };
  const orden = [...inv.cola].sort((a, b) => a.fecha.localeCompare(b.fecha));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      {inv.rechazos.map((r) => (
        <View key={r.movimiento.uuid} style={s.alerta}>
          <Text style={[s.alertaTexto, { fontWeight: '700' }]}>El servidor rechazó un movimiento</Text>
          <Text style={s.alertaTexto}>{describir(r.movimiento)}</Text>
          <Text style={s.alertaTexto}>{r.mensaje}</Text>
          <Pressable onPress={() => inv.descartarRechazo(r.movimiento.uuid)}>
            <Text style={[s.botonClaroTexto, { marginTop: 4 }]}>Ya revisé el inventario físico</Text>
          </Pressable>
        </View>
      ))}
      <Text style={s.titulo}>{orden.length ? `${orden.length} por enviar` : 'No hay movimientos pendientes'}</Text>
      {orden.map((m, i) => (
        <View key={m.uuid} style={s.tarjeta}>
          <Text style={s.nombre}>{i + 1}. {describir(m)}</Text>
          <Text style={s.tenue}>{new Date(m.fecha).toLocaleString('es-PE')}</Text>
        </View>
      ))}
      <Pressable style={s.boton} onPress={inv.sincronizar}><Text style={s.botonTexto}>Sincronizar ahora</Text></Pressable>
    </ScrollView>
  );
}
