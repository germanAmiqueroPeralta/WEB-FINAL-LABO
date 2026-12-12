import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform, Pressable, StatusBar as Barra, Text, View } from 'react-native';
import type { LineaConteo, Producto } from '@farmastock/shared';
import { Catalogo } from './src/Catalogo';
import { Cola } from './src/Cola';
import { Conteo } from './src/Conteo';
import { color } from './src/estilos';
import { Movimiento } from './src/Movimiento';
import { useInventario } from './src/useInventario';

type Pestana = 'catalogo' | 'conteo' | 'cola';
const ALTO_BARRA = Platform.select({ ios: 50, android: Barra.currentHeight ?? 24, default: 0 });

export default function App() {
  const inv = useInventario();
  const [pestana, setPestana] = useState<Pestana>('catalogo');
  const [elegido, setElegido] = useState<Producto | null>(null);
  const [conteo, setConteo] = useState<LineaConteo[]>([]);
  const avisos = inv.cola.length + inv.rechazos.length;

  const pestanas: { id: Pestana; texto: string }[] = [
    { id: 'catalogo', texto: 'Catálogo' },
    { id: 'conteo', texto: 'Conteo' },
    { id: 'cola', texto: avisos ? `Envíos (${avisos})` : 'Envíos' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: color.base, paddingTop: ALTO_BARRA }}>
        <View style={{ height: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>FarmaStock · Almacén</Text>
          <Text style={{ color: inv.enLinea ? '#9fe3c5' : '#ffc9c4', fontSize: 13 }}>{inv.enLinea ? 'En línea' : 'Sin conexión'}</Text>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {elegido ? (
          <Movimiento inv={inv} producto={elegido} alTerminar={() => setElegido(null)} />
        ) : pestana === 'catalogo' ? (
          <Catalogo inv={inv} alElegir={setElegido} />
        ) : pestana === 'conteo' ? (
          <Conteo inv={inv} lista={conteo} setLista={setConteo} />
        ) : (
          <Cola inv={inv} />
        )}
      </View>

      <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: color.borde, paddingBottom: Platform.OS === 'ios' ? 20 : 0 }}>
        {pestanas.map((p) => {
          const activa = !elegido && pestana === p.id;
          return (
            <Pressable key={p.id} style={{ flex: 1, height: 54, alignItems: 'center', justifyContent: 'center' }} onPress={() => { setElegido(null); setPestana(p.id); }}>
              <Text style={{ color: activa ? color.base : color.tenue, fontWeight: activa ? '700' : '400' }}>{p.texto}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
