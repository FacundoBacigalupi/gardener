import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CareCard } from '../../components/CareCard';
import { Button, Card } from '../../components/ui';
import { cancelReply, retryLast, sendMessage, useChatJob } from '../../lib/chat';
import { isDoubtful } from '../../lib/confidence';
import { deletePlant, getPlant, listEntries, type Entry, type Plant } from '../../lib/db';
import { savePhoto } from '../../lib/images';
import { isGroupReady, useModelState } from '../../lib/models';
import { commonName } from '../../lib/names';
import { askPhoto } from '../../lib/picker';
import { useAssistant } from '../../lib/settings';
import { plainText } from '../../lib/text';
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
  const job = useChatJob(plantId);
  const generating = !!job;

  const autoRan = useRef(false);
  const listRef = useRef<FlatList<Entry>>(null);

  useEffect(() => {
    void getPlant(plantId).then(setPlant);
  }, [plantId]);

  // The conversation is reloaded when each reply starts and ends.
  useEffect(() => {
    void listEntries(plantId).then((e) => {
      setEntries(e);
      setLoaded(true);
    });
  }, [plantId, generating]);

  const send = useCallback(
    async (rawText: string, photoUri: string | null) => {
      const text = rawText.trim() || (photoUri ? DEFAULT_PROMPT : '');
      if (!plant || !text) return;
      if (await sendMessage(plant, assistant, text, photoUri)) {
        setInput('');
        setPhoto(null);
      }
    },
    [plant, assistant],
  );

  // First automatic analysis right after adding the plant, if requested.
  useEffect(() => {
    if (first === '1' && loaded && plant?.cover_uri && entries.length === 0 && ready && !job && !autoRan.current) {
      autoRan.current = true;
      void send(DEFAULT_PROMPT, plant.cover_uri);
    }
  }, [first, loaded, plant, entries.length, ready, job, send]);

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
          cancelReply(plantId, true);
          await deletePlant(plantId);
          router.back();
        },
      },
    ]);

  const unanswered = !job && entries[entries.length - 1]?.role === 'user';
  const data: Entry[] = job
    ? [
        ...entries,
        {
          id: -1,
          plant_id: plantId,
          role: 'assistant',
          text: job.stream || (job.phase === 'loading' ? 'Cargando el modelo en tu móvil… (la primera vez tarda un poco)' : 'Mirando la foto…'),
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
              <CareCard species={plant.species} doubtful={isDoubtful(plant.confidence)} />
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
          ) : loaded && plant && unanswered ? (
            <Button title="Reintentar respuesta" kind="soft" onPress={() => void retryLast(plant, assistant)} style={{ marginTop: 8 }} />
          ) : loaded && plant?.cover_uri && entries.length === 0 && !job && first !== '1' ? (
            <Button title="Analizar su estado" kind="soft" onPress={() => void send(DEFAULT_PROMPT, plant.cover_uri)} style={{ marginTop: 8 }} />
          ) : undefined
        }
        renderItem={({ item }) => {
          const mine = item.role === 'user';
          return (
            <View style={[s.bubble, mine ? s.right : s.left, { backgroundColor: mine ? t.bubbleUser : t.bubbleAi, borderColor: t.border, borderWidth: mine ? 0 : 1 }]}>
              {item.image_uri ? <Image source={{ uri: item.image_uri }} style={s.msgImg} /> : null}
              {item.text ? <Text style={{ color: mine ? t.bubbleUserText : t.text, fontSize: 15, lineHeight: 21 }}>{plainText(item.text)}</Text> : null}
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
          <Pressable onPress={() => cancelReply(plantId)} style={[s.send, { backgroundColor: t.danger }]} accessibilityLabel="Detener">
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
