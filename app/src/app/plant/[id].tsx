import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CareCard } from '../../components/CareCard';
import { Button, Card } from '../../components/ui';
import { AIError, askAI } from '../../lib/ai';
import { careSheet } from '../../lib/care';
import { isDoubtful } from '../../lib/confidence';
import { Gallery, type GalleryPhoto } from '../../components/Gallery';
import { addEntry, addPhoto, deletePhoto, deletePlant, getPlant, listEntries, listPhotos, updatePlant, updatePlantCover, type Entry, type Plant, type PlantPhoto } from '../../lib/db';
import { savePhoto } from '../../lib/images';
import { LOCATIONS } from '../../lib/locations';
import { commonName, searchSpecies } from '../../lib/names';
import { askPhoto } from '../../lib/picker';
import { useAI } from '../../lib/settings';
import { familyOf, genusOf } from '../../lib/taxonomy';
import { plainText } from '../../lib/text';
import { useTheme } from '../../lib/theme';

const DEFAULT_PROMPT = 'Analiza el estado de mi planta con esta foto.';

export default function PlantScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plantId = Number(id);
  const ai = useAI();
  const chatReady = ai.provider !== 'none' && !!ai.aiKey;

  const [plant, setPlant] = useState<Plant | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [extra, setExtra] = useState<PlantPhoto[]>([]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ nickname: '', species: '', location: '' });

  // Every photo of the plant, once each: the cover, the ones added here and those sent in the chat.
  const gallery: GalleryPhoto[] = [];
  const seen = new Set<string>();
  const push = (g: GalleryPhoto) => {
    if (!seen.has(g.uri)) {
      seen.add(g.uri);
      gallery.push(g);
    }
  };
  if (plant?.cover_uri) push({ uri: plant.cover_uri, kind: 'cover' });
  extra.forEach((x) => push({ uri: x.uri, kind: 'added', id: x.id }));
  entries.forEach((e) => e.image_uri && push({ uri: e.image_uri, kind: 'chat' }));

  const addGalleryPhoto = async () => {
    const uri = await askPhoto();
    if (!uri) return;
    setAdding(true);
    try {
      const saved = await addPhoto(plantId, await savePhoto(uri));
      setExtra((prev) => [...prev, saved]);
    } catch (e: any) {
      Alert.alert('No se pudo guardar la foto', String(e?.message ?? e));
    } finally {
      setAdding(false);
    }
  };

  const removeGalleryPhoto = async (g: GalleryPhoto) => {
    if (g.id === undefined) return;
    await deletePhoto(g.id);
    setExtra((prev) => prev.filter((x) => x.id !== g.id));
  };

  const setCover = async (g: GalleryPhoto) => {
    if (!plant || g.uri === plant.cover_uri) return;
    // Keep the old cover in the gallery if it is not there under another kind.
    const old = plant.cover_uri;
    if (old && !extra.some((x) => x.uri === old) && !entries.some((e) => e.image_uri === old)) {
      const kept = await addPhoto(plantId, old);
      setExtra((prev) => [...prev, kept]);
    }
    await updatePlantCover(plantId, g.uri);
    setPlant({ ...plant, cover_uri: g.uri });
  };

  const startEdit = () => {
    if (!plant) return;
    setDraft({ nickname: plant.nickname, species: plant.species, location: plant.location });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!plant) return;
    const species = draft.species.trim() || plant.species;
    const nickname = draft.nickname.trim() || commonName(species)?.split(',')[0] || species;
    // A species the user typed is not a classifier result, so it carries no confidence.
    const confidence = species === plant.species ? plant.confidence : 0;
    await updatePlant(plantId, { nickname, species, confidence, location: draft.location });
    setPlant({ ...plant, nickname, species, confidence, location: draft.location });
    setEditing(false);
  };

  useEffect(() => {
    void getPlant(plantId).then((p) => {
      setPlant(p);
      setLoaded(true);
    });
    void listEntries(plantId).then(setEntries);
    void listPhotos(plantId).then(setExtra);
  }, [plantId]);

  /** Asks the AI to answer `user`, given the conversation before it, and saves the reply. */
  const answer = async (history: Entry[], user: Entry) => {
    if (!plant) return;
    setSending(true);
    try {
      const reply = await askAI(plant, history, user.text, user.image_uri);
      const saved = await addEntry({ plant_id: plantId, role: 'assistant', text: reply, image_uri: null });
      setEntries((prev) => [...prev, saved]);
    } catch (e) {
      Alert.alert('No se pudo obtener respuesta', e instanceof AIError ? e.message : 'Falló la consulta a la IA.');
    } finally {
      setSending(false);
    }
  };

  const send = async (rawText: string, photoUri: string | null) => {
    const text = rawText.trim() || (photoUri ? DEFAULT_PROMPT : '');
    if (!plant || !text || sending) return;
    const history = entries;
    const user = await addEntry({ plant_id: plantId, role: 'user', text, image_uri: photoUri });
    setEntries([...history, user]);
    setInput('');
    setPhoto(null);
    await answer(history, user);
  };

  const retry = () => {
    const last = entries[entries.length - 1];
    if (last?.role === 'user' && !sending) void answer(entries.slice(0, -1), last);
  };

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

  if (loaded && !plant) {
    return (
      <View style={[s.center, { backgroundColor: t.bg }]}>
        <Text style={{ color: t.text }}>Esta planta ya no existe.</Text>
      </View>
    );
  }

  const unanswered = chatReady && !sending && entries[entries.length - 1]?.role === 'user';
  const canSend = chatReady && !sending && (!!input.trim() || !!photo);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <Stack.Screen
        options={{
          title: plant?.nickname ?? 'Planta',
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 20 }}>
              <Pressable onPress={editing ? () => setEditing(false) : startEdit} hitSlop={12} accessibilityLabel="Editar planta">
                <Text style={{ fontSize: 20 }}>✏️</Text>
              </Pressable>
              <Pressable onPress={remove} hitSlop={12} accessibilityLabel="Eliminar planta">
                <Text style={{ fontSize: 20 }}>🗑️</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[s.list, { paddingBottom: 24 }]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => entries.length && scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {plant ? (
          <>
            {plant.cover_uri ? <Image source={{ uri: plant.cover_uri }} style={s.cover} /> : null}
            <Gallery photos={gallery} onAdd={addGalleryPhoto} onRemove={removeGalleryPhoto} onSetCover={setCover} busy={adding} />
            {editing ? (
              <Card style={{ gap: 8 }}>
                <Text style={[s.heading, { color: t.text }]}>Editar planta</Text>
                <Text style={{ color: t.text }}>Apodo</Text>
                <TextInput value={draft.nickname} onChangeText={(v) => setDraft({ ...draft, nickname: v })} style={[s.edit, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]} placeholderTextColor={t.muted} />
                <Text style={{ color: t.text }}>Especie</Text>
                <TextInput value={draft.species} onChangeText={(v) => setDraft({ ...draft, species: v })} style={[s.edit, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]} placeholderTextColor={t.muted} />
                {draft.species.trim() !== plant.species
                  ? searchSpecies(draft.species)
                      .filter((x) => x !== draft.species)
                      .map((x) => (
                        <Pressable key={x} onPress={() => setDraft({ ...draft, species: x })}>
                          <Text style={{ color: t.text, paddingVertical: 4 }}>
                            {commonName(x) ? `${commonName(x)!.split(',')[0]} · ` : ''}
                            <Text style={{ fontStyle: 'italic' }}>{x}</Text>
                          </Text>
                        </Pressable>
                      ))
                  : null}
                <Text style={{ color: t.text }}>Ubicación</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {LOCATIONS.map((l) => (
                    <Pressable key={l} onPress={() => setDraft({ ...draft, location: l })} style={[s.chip, { borderColor: t.border, backgroundColor: draft.location === l ? t.primary : t.card }]}>
                      <Text style={{ color: draft.location === l ? t.onPrimary : t.text }}>{l}</Text>
                    </Pressable>
                  ))}
                </View>
                <Button title="Guardar cambios" onPress={saveEdit} />
                <Button title="Cancelar" kind="soft" onPress={() => setEditing(false)} />
              </Card>
            ) : null}
            <Card style={{ gap: 4 }}>
              <Text style={{ color: t.text, fontStyle: 'italic', fontSize: 16, fontWeight: '600' }}>
                {commonName(plant.species) ? `${commonName(plant.species)!.split(',')[0]} · ` : ''}
                {plant.species}
              </Text>
              <Text style={{ color: t.muted }}>
                {plant.confidence > 0
                  ? `Identificada con ${Math.round(plant.confidence * 100)} % de confianza`
                  : plant.confidence < 0
                    ? 'Especie propuesta por un asistente, sin verificar'
                    : 'Especie indicada por ti'}
                {plant.location ? ` · ${plant.location}` : ''}
              </Text>
              {familyOf(plant.species) ? (
                <Text style={{ color: t.muted }}>
                  Familia: {familyOf(plant.species)} · Género: <Text style={{ fontStyle: 'italic' }}>{genusOf(plant.species)}</Text>
                </Text>
              ) : null}
            </Card>
            <CareCard species={plant.species} doubtful={isDoubtful(plant.confidence)} />
            {!careSheet(plant.species) ? (
              <Text style={{ color: t.muted, fontSize: 13 }}>Todavía no hay ficha de cuidados para esta planta.</Text>
            ) : null}
          </>
        ) : null}

        {entries.length ? <Text style={[s.heading, { color: t.text }]}>Conversación</Text> : null}
        {entries.map((item) => {
          const mine = item.role === 'user';
          return (
            <View key={item.id} style={[s.bubble, mine ? s.right : s.left, { backgroundColor: mine ? t.bubbleUser : t.bubbleAi, borderColor: t.border, borderWidth: mine ? 0 : 1 }]}>
              {item.image_uri ? <Image source={{ uri: item.image_uri }} style={s.msgImg} /> : null}
              {item.text ? <Text style={{ color: mine ? t.bubbleUserText : t.text, fontSize: 15, lineHeight: 21 }}>{plainText(item.text)}</Text> : null}
            </View>
          );
        })}
        {sending ? (
          <View style={[s.bubble, s.left, { backgroundColor: t.bubbleAi, borderColor: t.border, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <ActivityIndicator color={t.primary} />
            <Text style={{ color: t.muted }}>Pensando…</Text>
          </View>
        ) : null}
        {unanswered ? <Button title="Reintentar respuesta" kind="soft" onPress={retry} /> : null}

        {!chatReady ? (
          <Card style={{ gap: 8, backgroundColor: t.primarySoft }}>
            <Text style={{ color: t.text, fontWeight: '700' }}>¿Quieres conversar sobre esta planta?</Text>
            <Text style={{ color: t.text }}>
              Puedes usar tu propia clave de una IA (por ejemplo Claude) para preguntarle por su estado y pedir ayuda con un diagnóstico, con fotos. Es opcional.
            </Text>
            <Button title="Ir a Ajustes" onPress={() => router.push('/models')} />
          </Card>
        ) : !entries.length && plant?.cover_uri ? (
          <Button title="Analizar su estado con la foto" kind="soft" onPress={() => void send(DEFAULT_PROMPT, null)} disabled={sending} />
        ) : null}
        <Text style={{ color: t.muted, fontSize: 12 }}>
          La identificación y las respuestas de la IA pueden equivocarse. Ante dudas serias, consulta a un vivero o a un especialista, y no consumas ni des a mascotas una planta basándote solo en esta app.
        </Text>
      </ScrollView>

      {chatReady ? (
        <>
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
            <Pressable onPress={attach} disabled={sending} style={s.iconBtn} accessibilityLabel="Añadir foto">
              <Text style={{ fontSize: 24, opacity: sending ? 0.4 : 1 }}>📷</Text>
            </Pressable>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Pregunta sobre tu planta o cuéntame qué pasa…"
              placeholderTextColor={t.muted}
              multiline
              editable={!sending}
              style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
            />
            <Pressable
              onPress={() => void send(input, photo)}
              disabled={!canSend}
              style={[s.send, { backgroundColor: t.primary, opacity: canSend ? 1 : 0.4 }]}
              accessibilityLabel="Enviar"
            >
              <Text style={{ color: t.onPrimary, fontSize: 18 }}>➤</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  edit: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, gap: 8, flexGrow: 1 },
  cover: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  heading: { fontSize: 16, fontWeight: '700', marginTop: 12 },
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
