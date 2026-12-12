import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { estadoStock, type Producto } from '@farmastock/shared';
import { color, s } from './estilos';
import type { Inventario } from './useInventario';

export function Catalogo({ inv, alElegir }: { inv: Inventario; alElegir: (p: Producto) => void }) {
  const [texto, setTexto] = useState('');
  const visibles = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return inv.productos.filter((p) => `${p.sku} ${p.nombre} ${p.codigoBarras}`.toLowerCase().includes(t));
  }, [texto, inv.productos]);

  return (
    <View style={s.pantalla}>
      <TextInput style={s.campo} value={texto} onChangeText={setTexto} placeholder="Buscar producto o código" placeholderTextColor={color.tenue} />
      <FlatList
        data={visibles}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ gap: 8 }}
        ListEmptyComponent={<Text style={s.tenue}>No hay productos para mostrar.</Text>}
        renderItem={({ item }) => {
          const stock = inv.stockLocal(item);
          const critico = estadoStock({ stockActual: stock, stockMinimo: item.stockMinimo }) === 'critico';
          return (
            <Pressable style={s.tarjeta} onPress={() => alElegir(item)} accessibilityRole="button">
              <View style={s.fila}>
                <Text style={s.nombre}>{item.nombre}</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: critico ? color.rojo : color.verde }}>{stock}</Text>
              </View>
              <Text style={s.tenue}>
                {item.sku} · S/ {item.precioVenta.toFixed(2)}
                {critico ? ` · reponer (mín. ${item.stockMinimo})` : ''}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
