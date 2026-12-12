import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { TIPOS_MOVIMIENTO, type Producto } from '@farmastock/shared';
import { color, s } from './estilos';
import type { Inventario } from './useInventario';

export function Movimiento({ inv, producto, alTerminar }: { inv: Inventario; producto: Producto; alTerminar: () => void }) {
  const [tipo, setTipo] = useState<(typeof TIPOS_MOVIMIENTO)[number]>('SALIDA');
  const [cantidad, setCantidad] = useState('1');
  const [lote, setLote] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const confirmar = async () => {
    const fallo = await inv.registrar({
      productoId: producto.id,
      tipo,
      cantidad: Number(cantidad),
      lote: tipo === 'ENTRADA' && lote ? lote.trim().toUpperCase() : null,
      motivo,
    });
    if (fallo) setError(fallo);
    else alTerminar();
  };

  return (
    <View style={s.pantalla}>
      <View style={s.tarjeta}>
        <Text style={s.titulo}>{producto.nombre}</Text>
        <Text style={s.tenue}>{producto.sku} · stock {inv.stockLocal(producto)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {TIPOS_MOVIMIENTO.map((t) => (
          <Pressable key={t} style={[tipo === t ? s.boton : s.botonClaro, { flex: 1, paddingHorizontal: 4 }]} onPress={() => setTipo(t)}>
            <Text style={tipo === t ? s.botonTexto : s.botonClaroTexto}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.tenue}>Cantidad</Text>
      <TextInput style={s.campo} value={cantidad} onChangeText={setCantidad} keyboardType="number-pad" accessibilityLabel="Cantidad" />
      {tipo === 'ENTRADA' && (
        <>
          <Text style={s.tenue}>Lote</Text>
          <TextInput style={s.campo} value={lote} onChangeText={setLote} placeholder="L-MED2701" placeholderTextColor={color.tenue} autoCapitalize="characters" />
        </>
      )}
      <Text style={s.tenue}>Motivo</Text>
      <TextInput style={s.campo} value={motivo} onChangeText={setMotivo} accessibilityLabel="Motivo" />
      {error && <View style={s.alerta}><Text style={s.alertaTexto}>{error}</Text></View>}
      <Pressable style={s.boton} onPress={confirmar}><Text style={s.botonTexto}>Confirmar</Text></Pressable>
      <Pressable style={s.botonClaro} onPress={alTerminar}><Text style={s.botonClaroTexto}>Cancelar</Text></Pressable>
    </View>
  );
}
