import { useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';

export type GalleryPhoto = {
  uri: string;
  /** Where it came from; only the photos added to the gallery can be removed from it. */
  kind: 'cover' | 'added' | 'chat';
  /** Row id in plant_photos, for the added ones. */
  id?: number;
};

const LABEL = { cover: 'Portada', added: 'Añadida', chat: 'Enviada en el chat' } as const;

/** Photo strip with a button to add more, and a full-screen viewer to swipe through all of them. */
export function Gallery({
  photos,
  onAdd,
  onRemove,
  onSetCover,
  busy,
}: {
  photos: GalleryPhoto[];
  onAdd: () => void;
  onRemove: (photo: GalleryPhoto) => void;
  onSetCover: (photo: GalleryPhoto) => void;
  busy?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);

  const current = open === null ? null : photos[Math.min(page, photos.length - 1)];

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
        {photos.map((p, i) => (
          <Pressable
            key={p.uri}
            onPress={() => {
              setPage(i);
              setOpen(i);
            }}
            accessibilityLabel={`Ver foto ${i + 1} de ${photos.length}`}
          >
            <Image source={{ uri: p.uri }} style={[s.thumb, { borderColor: t.border }]} />
          </Pressable>
        ))}
        <Pressable
          onPress={busy ? undefined : onAdd}
          accessibilityLabel="Añadir foto"
          style={[s.thumb, s.add, { borderColor: t.border, backgroundColor: t.card, opacity: busy ? 0.5 : 1 }]}
        >
          <Text style={{ fontSize: 28, color: t.primary }}>＋</Text>
          <Text style={{ color: t.muted, fontSize: 12 }}>Foto</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={open !== null} animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <View style={s.viewer}>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onLayout={() => pager.current?.scrollTo({ x: (open ?? 0) * width, animated: false })}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {photos.map((p) => (
              <View key={p.uri} style={{ width, height }}>
                <Image source={{ uri: p.uri }} style={{ width, height }} resizeMode="contain" />
              </View>
            ))}
          </ScrollView>
          <View style={[s.bar, { top: insets.top + 8 }]}>
            <Text style={s.barText}>
              {Math.min(page, photos.length - 1) + 1} / {photos.length}
              {current ? ` · ${LABEL[current.kind]}` : ''}
            </Text>
            <Pressable onPress={() => setOpen(null)} hitSlop={12} accessibilityLabel="Cerrar">
              <Text style={s.barText}>✕</Text>
            </Pressable>
          </View>
          {current && current.kind !== 'cover' ? (
            <Pressable
              onPress={() => {
                onSetCover(current);
                setPage(0);
                pager.current?.scrollTo({ x: 0, animated: false });
              }}
              style={[s.remove, { bottom: insets.bottom + (current.kind === 'added' ? 72 : 16) }]}
              accessibilityLabel="Usar esta foto como portada"
            >
              <Text style={s.barText}>⭐ Usar como portada</Text>
            </Pressable>
          ) : null}
          {current?.kind === 'added' ? (
            <Pressable
              onPress={() => {
                onRemove(current);
                if (photos.length <= 1) setOpen(null);
                setPage((x) => Math.max(0, Math.min(x, photos.length - 2)));
              }}
              style={[s.remove, { bottom: insets.bottom + 16 }]}
              accessibilityLabel="Quitar esta foto"
            >
              <Text style={s.barText}>🗑️ Quitar foto</Text>
            </Pressable>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  strip: { gap: 8, paddingVertical: 2 },
  thumb: { width: 84, height: 84, borderRadius: 12, borderWidth: 1 },
  add: { alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' },
  viewer: { flex: 1, backgroundColor: '#000' },
  bar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  remove: { position: 'absolute', alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
});
