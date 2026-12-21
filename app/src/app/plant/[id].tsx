import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CareCard } from '../../components/CareCard';
import { Button, Card } from '../../components/ui';
import { askAssistant, buildMessages, loadAssistant, stopAssistant } from '../../lib/assistant';
import { addEntry, deletePlant, getPlant, listEntries, type Entry, type Plant } from '../../lib/db';
import { savePhoto } from '../../lib/images';
import { isGroupReady, useModelState } from '../../lib/models';
import { commonName } from '../../lib/names';
import { askPhoto } from '../../lib/picker';
import { useAssistant } from '../../lib/settings';
import { useTheme } from '../../lib/theme';

const DEFAULT_PROMPT = 'Analiza el estado de mi planta con esta foto.';

export default function PlantScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { id, first } = useLocalSearchParams<{ id: string; first?: string }>();
  const plantId = Number(id);
  const assistant = useAssistant();
  const st = useModelState();
  const ready = isGroupReady([assistant.model, assistant.mmproj], st);

  const [plant, setPlant] = useState<Plant | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'thinking' | 'streaming'>('idle');
  const [stream, setStream] = useState('');

  const busy = useRef(false);
  const autoRan = useRef(false);
  const listRef = useRef<FlatList<Entry>>(null);
  const entriesRef = useRef<Entry[]>([]);
  entriesRef.current = entries;

  useEffect(() => {
    (async () => {
      const [p, e] = await Promise.all([getPlant(plantId), listEntries(plantId)]);
      setPlant(p);
      setEntries(e);
      setLoaded(true);
    })();
  }, [plantId]);

  const send = useCallback(
    async (rawText: string, photoUri: string | null) => {
      if (busy.current || !plant) return;
      const text = rawText.trim() || (photoUri ? DEFAULT_PROMPT : '');
      if (!text) return;
      busy.current = true;
      try {
        const history = entriesRef.current;
        const userEntry = await addEntry({ plant_id: plant.id, role: 'user', text, image_uri: photoUri });
        setEntries((e) => [...e, userEntry]);
        setInput('');
        setPhoto(null);
        setStream('');
        setPhase('loading');
        await loadAssistant(assistant);
        setPhase('thinking');
        const reply = await askAssistant(assistant, buildMessages(plant, history, text, photoUri, assistant.id !== 'smolvlm2-500m'), (partial) => {
          setPhase('streaming');
          setStream(partial);
        });
        const saved = await addEntry({
          plant_id: plant.id,
          role: 'assistant',
          text: reply || 'No he podido generar una respuesta. Prueba de nuevo con otra foto.',
          image_uri: null,
        });
        setEntries((e) => [...e, saved]);
      } catch (err: any) {
        Alert.alert('El asistente falló', String(err?.message ?? err));
      } finally {
        busy.current = false;
        setPhase('idle');
        setStream('');
      }
    },
    [plant, assistant],
  );

  // Primer análisis automático justo después de dar de alta la planta.
  useEffect(() => {
    if (first === '1' && loaded && plant?.cover_uri && entries.length === 0 && ready && !autoRan.current) {
      autoRan.current = true;
      void send(DEFAULT_PROMPT, plant.cover_uri);
    }
  }, [first, loaded, plant, entries.length, ready, send]);

  const attach = async () => {
    const uri = await askPhoto();
    if (!uri) return;
    try {
      setPhoto(await savePhoto(uri));
    } catch (e: any) {
      Alert.alert('No se pudo usar la foto', String(e?.message ?? e));
    }
  };

  const remove = () =>
    Alert.alert('Eliminar planta', 'Se borrarán también sus fotos y conversaciones.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deletePlant(plantId);
          router.back();
        },
      },
    ]);

  const generating = phase !== 'idle';
  const data: Entry[] = generating
    ? [
        ...entries,
        {
          id: -1,
          plant_id: plantId,
          role: 'assistant',
          text: stream || (phase === 'loading' ? 'Cargando el modelo en tu móvil… (la primera vez tarda un poco)' : 'Mirando la foto…'),
          image_uri: null,
          created_at: 0,
        },
      ]
    : entries;

  if (loaded && !plant) {
    return (
      <View style={[s.center, { backgroundColor: t.bg }]}>
        <Text style={{ color: t.text }}>Esta planta ya no existe.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <Stack.Screen
        options={{
          title: plant?.nickname ?? 'Planta',
          headerRight: () => (
            <Pressable onPress={remove} hitSlop={12} accessibilityLabel="Eliminar planta">
              <Text style={{ fontSize: 20 }}>🗑️</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={s.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          plant ? (
            <View style={{ gap: 8, marginBottom: 8 }}>
              <Card style={{ gap: 4 }}>
                <Text style={{ color: t.text, fontStyle: 'italic', fontSize: 16, fontWeight: '600' }}>
                  {commonName(plant.species) ? `${commonName(plant.species)!.split(',')[0]} · ` : ''}
                  {plant.species}
                </Text>
                <Text style={{ color: t.muted }}>
                  {plant.confidence > 0
                    ? `Identificada con ${Math.round(plant.confidence * 100)} % de confianza`
                    : plant.confidence < 0
                      ? 'Especie propuesta por el asistente'
                      : 'Especie indicada por ti'}
                  {plant.location ? ` · ${plant.location}` : ''}
                </Text>
                <Text style={{ color: t.muted, fontSize: 12 }}>
                  Las respuestas las genera una IA que corre en tu móvil y puede equivocarse. Ante dudas serias, consulta a un vivero.
                </Text>
              </Card>
              <CareCard species={plant.species} doubtful={plant.confidence !== 0 && plant.confidence < 0.4} />
            </View>
          ) : undefined
        }
        ListFooterComponent={
          !ready ? (
            <Card style={{ gap: 8, backgroundColor: t.primarySoft, marginTop: 8 }}>
              <Text style={{ color: t.text, fontWeight: '700' }}>Falta el asistente</Text>
              <Text style={{ color: t.text }}>Descarga «{assistant.label}» para que pueda analizar tus fotos y responderte.</Text>
              <Button title="Ir a Modelos" onPress={() => router.push('/models')} />
            </Card>
          ) : undefined
        }
        renderItem={({ item }) => {
          const mine = item.role === 'user';
          return (
            <View style={[s.bubble, mine ? s.right : s.left, { backgroundColor: mine ? t.bubbleUser : t.bubbleAi, borderColor: t.border, borderWidth: mine ? 0 : 1 }]}>
              {item.image_uri ? <Image source={{ uri: item.image_uri }} style={s.msgImg} /> : null}
              {item.text ? <Text style={{ color: mine ? t.bubbleUserText : t.text, fontSize: 15, lineHeight: 21 }}>{item.text.replace(/\*\*/g, '')}</Text> : null}
            </View>
          );
        }}
      />

      {photo ? (
        <View style={[s.preview, { backgroundColor: t.card, borderColor: t.border }]}>
          <Image source={{ uri: photo }} style={s.previewImg} />
          <Text style={{ color: t.muted, flex: 1 }}>Foto lista para enviar</Text>
          <Pressable onPress={() => setPhoto(null)} hitSlop={10}>
            <Text style={{ color: t.danger, fontSize: 18 }}>✕</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[s.bar, { backgroundColor: t.card, borderTopColor: t.border, paddingBottom: insets.bottom + 8 }]}>
        <Pressable onPress={attach} disabled={generating} style={s.iconBtn} accessibilityLabel="Añadir foto">
          <Text style={{ fontSize: 24, opacity: generating ? 0.4 : 1 }}>📷</Text>
        </Pressable>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Cuéntame qué ha pasado…"
          placeholderTextColor={t.muted}
          multiline
          editable={!generating}
          style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
        />
        {generating ? (
          <Pressable onPress={() => void stopAssistant()} style={[s.send, { backgroundColor: t.danger }]} accessibilityLabel="Detener">
            <Text style={{ color: '#fff', fontSize: 18 }}>■</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => void send(input, photo)}
            disabled={!ready || (!input.trim() && !photo)}
            style={[s.send, { backgroundColor: t.primary, opacity: !ready || (!input.trim() && !photo) ? 0.4 : 1 }]}
            accessibilityLabel="Enviar"
          >
            <Text style={{ color: t.onPrimary, fontSize: 18 }}>➤</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, gap: 8, flexGrow: 1 },
  bubble: { maxWidth: '88%', borderRadius: 16, padding: 10, gap: 8 },
  left: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  right: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  msgImg: { width: 220, height: 220, borderRadius: 10 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderTopWidth: 1 },
  previewImg: { width: 48, height: 48, borderRadius: 8 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 8, borderTopWidth: 1 },
  iconBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, maxHeight: 120, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  send: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
