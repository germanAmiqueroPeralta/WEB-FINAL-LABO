import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { ajusteSchema, registrarEscaneo, type LineaConteo } from '@farmastock/shared';
import { enviarConteo } from './api';
import { color, s } from './estilos';
import type { Inventario } from './useInventario';

const PAUSA_MISMO_CODIGO = 1500;

interface Props {
  inv: Inventario;
  lista: LineaConteo[];
  setLista: React.Dispatch<React.SetStateAction<LineaConteo[]>>;
}

export function Conteo({ inv, lista, setLista }: Props) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [camara, setCamara] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const ultimo = useRef({ codigo: '', hora: 0 });

  const leer = (leido: string) => {
    const producto = inv.productos.find((p) => p.codigoBarras === leido.trim());
    if (!producto) return setMensaje({ ok: false, texto: `El código ${leido} no está en el catálogo` });
    setLista((l) => registrarEscaneo(l, producto));
    setMensaje({ ok: true, texto: `+1 ${producto.nombre}` });
  };

  // La cámara informa el mismo código varias veces por segundo mientras lo enfoca.
  const alEscanear = ({ data }: { data: string }) => {
    const ahora = Date.now();
    if (data === ultimo.current.codigo && ahora - ultimo.current.hora < PAUSA_MISMO_CODIGO) return;
    ultimo.current = { codigo: data, hora: ahora };
    leer(data);
  };

  const abrirCamara = async () => {
    const p = permiso?.granted ? permiso : await pedirPermiso();
    if (p.granted) setCamara(true);
    else setMensaje({ ok: false, texto: 'Sin permiso de cámara. Puede escribir el código.' });
  };

  const enviar = async () => {
    const pendientes: LineaConteo[] = [];
    for (const l of lista) {
      const ajuste = ajusteSchema.parse({ productoId: l.productoId, cantidadContada: l.cantidad, motivo: 'Conteo en almacén' });
      const r = await enviarConteo(ajuste);
      if (r.estado !== 'ok') pendientes.push(l);
    }
    setLista(pendientes);
    setMensaje(
      pendientes.length
        ? { ok: false, texto: `${pendientes.length} productos no se enviaron. Reintente con conexión.` }
        : { ok: true, texto: 'Conteo enviado. Falta que el supervisor lo apruebe.' },
    );
  };

  return (
    <View style={s.pantalla}>
      {camara ? (
        <CameraView
          style={{ height: 180, borderRadius: 8, overflow: 'hidden' }}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'code128'] }}
          onBarcodeScanned={alEscanear}
        />
      ) : (
        <Pressable style={s.botonClaro} onPress={abrirCamara}><Text style={s.botonClaroTexto}>Escanear con la cámara</Text></Pressable>
      )}
      <TextInput
        style={s.campo}
        value={codigo}
        onChangeText={setCodigo}
        onSubmitEditing={() => { leer(codigo); setCodigo(''); }}
        placeholder="O escriba el código y presione Enter"
        placeholderTextColor={color.tenue}
        keyboardType="number-pad"
        submitBehavior="submit"
      />
      {mensaje && (
        <View style={mensaje.ok ? s.aviso : s.alerta}>
          <Text style={mensaje.ok ? s.avisoTexto : s.alertaTexto}>{mensaje.texto}</Text>
        </View>
      )}
      <FlatList
        data={lista}
        keyExtractor={(l) => l.codigoBarras}
        contentContainerStyle={{ gap: 8 }}
        ListEmptyComponent={<Text style={s.tenue}>Todavía no hay productos en este conteo.</Text>}
        renderItem={({ item }) => (
          <View style={[s.tarjeta, s.fila]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={s.nombre}>{item.nombre}</Text>
              <Text style={s.tenue}>{item.codigoBarras}</Text>
            </View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: color.texto }}>{item.cantidad}</Text>
          </View>
        )}
      />
      {lista.length > 0 && (
        <Pressable style={s.boton} onPress={enviar}><Text style={s.botonTexto}>Enviar conteo al supervisor</Text></Pressable>
      )}
    </View>
  );
}
