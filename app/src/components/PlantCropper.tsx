import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './ui';

export type SourcePhoto = { uri: string; width: number; height: number };

/** Cuadro de recorte en coordenadas de la imagen tal como se ve en pantalla. */
type Frame = { x: number; y: number; size: number };

const MIN_SIZE = 80;

function clamp(f: Frame, w: number, h: number): Frame {
  const size = Math.min(Math.max(f.size, MIN_SIZE), w, h);
  return {
    size,
    x: Math.min(Math.max(f.x, 0), w - size),
    y: Math.min(Math.max(f.y, 0), h - size),
  };
}

const resized = (f: Frame, size: number): Frame => ({ x: f.x - (size - f.size) / 2, y: f.y - (size - f.size) / 2, size });

/**
 * El usuario encuadra la planta antes de identificarla: el clasificador acierta
 * mucho más cuando la planta llena la foto que con pared y macetas alrededor.
 */
export function PlantCropper({ photo, onDone, onCancel }: { photo: SourcePhoto; onDone: (uri: string) => void; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [busy, setBusy] = useState(false);

  const scale = area ? Math.min(area.width / photo.width, area.height / photo.height) : 0;
  const w = photo.width * scale;
  const h = photo.height * scale;
  // Hasta que el usuario toque: el cuadrado central más grande posible.
  const side = Math.min(w, h);
  const current: Frame = frame ?? { x: (w - side) / 2, y: (h - side) / 2, size: side };

  // El gesto se crea una sola vez, así que lee los valores vigentes desde un ref.
  const live = useRef({ current, w, h });
  live.current = { current, w, h };
  const start = useRef<{ frame: Frame; dx: number; dy: number; distance: number }>({ frame: current, dx: 0, dy: 0, distance: 0 });
  const fingers = useRef(0);

  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        fingers.current = 0;
      },
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches;
        const distance = touches.length > 1 ? Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY) : 0;
        const { current: now, w: maxW, h: maxH } = live.current;
        // Al poner o quitar un dedo se toma una nueva referencia para que el cuadro no salte.
        if (touches.length !== fingers.current) {
          fingers.current = touches.length;
          start.current = { frame: now, dx: g.dx, dy: g.dy, distance };
          return;
        }
        const s = start.current;
        const next =
          distance && s.distance
            ? resized(s.frame, s.frame.size * (distance / s.distance))
            : { ...s.frame, x: s.frame.x + g.dx - s.dx, y: s.frame.y + g.dy - s.dy };
        setFrame(clamp(next, maxW, maxH));
      },
    }),
  );

  const zoom = (factor: number) => setFrame(clamp(resized(current, current.size * factor), w, h));

  const confirm = async () => {
    setBusy(true);
    try {
      const size = Math.min(Math.round(current.size / scale), photo.width, photo.height);
      const ctx = ImageManipulator.manipulate(photo.uri);
      ctx.crop({
        originX: Math.min(Math.round(current.x / scale), photo.width - size),
        originY: Math.min(Math.round(current.y / scale), photo.height - size),
        width: size,
        height: size,
      });
      const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
      onDone(out.uri);
    } catch (e: any) {
      setBusy(false);
      Alert.alert('No se pudo recortar la foto', String(e?.message ?? e));
    }
  };

  const shade = [s.shade, { position: 'absolute' as const }];
  return (
    <Modal visible animationType="slide" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <View style={[s.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
        <Text style={s.title}>Encuadra la planta</Text>
        <Text style={s.hint}>Arrastra el cuadro y pellizca para cambiar el tamaño. Que la planta lo llene.</Text>

        <View style={s.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
          {area ? (
            <View style={{ width: w, height: h, overflow: 'hidden' }} {...pan.panHandlers}>
              <Image source={{ uri: photo.uri }} style={{ width: w, height: h }} />
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <View style={[shade, { left: 0, top: 0, width: w, height: current.y }]} />
                <View style={[shade, { left: 0, top: current.y + current.size, width: w, bottom: 0 }]} />
                <View style={[shade, { left: 0, top: current.y, width: current.x, height: current.size }]} />
                <View style={[shade, { left: current.x + current.size, top: current.y, right: 0, height: current.size }]} />
                <View style={[s.frame, { left: current.x, top: current.y, width: current.size, height: current.size }]} />
              </View>
            </View>
          ) : null}
        </View>

        <View style={s.zoomRow}>
          <Pressable onPress={() => zoom(0.85)} style={s.zoom} accessibilityLabel="Cuadro más pequeño">
            <Text style={s.zoomText}>−</Text>
          </Pressable>
          <Pressable onPress={() => zoom(1 / 0.85)} style={s.zoom} accessibilityLabel="Cuadro más grande">
            <Text style={s.zoomText}>+</Text>
          </Pressable>
        </View>

        {busy ? <ActivityIndicator color="#fff" size="large" /> : <Button title="Identificar" onPress={confirm} disabled={!area} />}
        <Button title="Cancelar" kind="soft" onPress={onCancel} disabled={busy} />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0d140f', paddingHorizontal: 16, gap: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  hint: { color: '#b8c7bc', fontSize: 14 },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shade: { backgroundColor: 'rgba(0,0,0,0.55)' },
  frame: { position: 'absolute', borderWidth: 2, borderColor: '#fff', borderRadius: 4 },
  zoomRow: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  zoom: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  zoomText: { color: '#fff', fontSize: 26, lineHeight: 30 },
});
