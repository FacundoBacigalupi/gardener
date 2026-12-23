import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { PlantCropper, type SourcePhoto } from '../components/PlantCropper';
import { Button, Card } from '../components/ui';
import { identifyWithAssistant } from '../lib/assistant';
import type { Prediction } from '../lib/classifier';
import { confidenceLevel } from '../lib/confidence';
import { identifyPlant, type Identification } from '../lib/identify';
import { createPlant } from '../lib/db';
import { preparePhoto, savePhoto } from '../lib/images';
import { isGroupReady, useModelState } from '../lib/models';
import { useAssistant } from '../lib/settings';
import { commonName, isKnownSpecies, searchSpecies } from '../lib/names';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { askPhoto } from '../lib/picker';
import { useTheme } from '../lib/theme';

const LOCATIONS = ['Interior', 'Exterior', 'Terraza / balcón', 'Invernadero'];

export default function NewPlant() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const assistant = useAssistant();
  const models = useModelState();
  // SmolVLM is too small to recognize species: only the larger ones are asked.
  const canAsk = assistant.id !== 'smolvlm2-500m' && isGroupReady([assistant.model, assistant.mmproj], models);
  const [second, setSecond] = useState<{ species: string; common: string | null } | null>(null);
  const [asking, setAsking] = useState(false);
  const request = useRef(0);
  const hint = useRef<(() => void) | null>(null);

  const [photo, setPhoto] = useState<string | null>(null);
  const [framing, setFraming] = useState<SourcePhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [info, setInfo] = useState<Pick<Identification, 'source' | 'calibrated' | 'notice'> | null>(null);
  const [species, setSpecies] = useState('');
  // Where the chosen species comes from.
  const [source, setSource] = useState<'classifier' | 'assistant' | 'user'>('classifier');
  const [nickname, setNickname] = useState('');
  const [location, setLocation] = useState(LOCATIONS[0]);

  /** Asks the assistant in the background; discarded if the photo changes. */
  const askSecondOpinion = async (uri: string) => {
    const id = ++request.current;
    hint.current?.();
    setSecond(null);
    if (!canAsk) return;
    setAsking(true);
    try {
      const pending = identifyWithAssistant(assistant, uri);
      hint.current = pending.cancel;
      const r = await pending.promise;
      // Only a hint: it never changes the choice on its own.
      if (id === request.current) setSecond(r);
    } catch {
      // Only an aid: if it fails, the classifier candidates remain.
    } finally {
      if (id === request.current) setAsking(false);
    }
  };

  const take = async () => {
    const uri = await askPhoto();
    if (!uri) return;
    setBusy(true);
    try {
      setFraming(await preparePhoto(uri));
    } catch (e: any) {
      Alert.alert('No se pudo usar la foto', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const identify = async (uri: string) => {
    setFraming(null);
    setBusy(true);
    try {
      const saved = await savePhoto(uri);
      setPhoto(saved);
      const { predictions: p, ...rest } = await identifyPlant(saved, 5);
      setInfo(rest);
      setPreds(p);
      setSpecies(p[0]?.label ?? '');
      setSource('classifier');
      void askSecondOpinion(saved);
    } catch (e: any) {
      Alert.alert('No se pudo identificar', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const choose = (name: string, from: 'classifier' | 'assistant' | 'user') => {
    setSpecies(name);
    setSource(from);
  };

  const save = async (analyze: boolean) => {
    if (!photo) return;
    request.current++; // the hint no longer matters
    hint.current?.();
    const name = species.trim() || 'Planta sin identificar';
    // Database convention: >0 classifier, 0 user, -1 assistant.
    const conf = source === 'assistant' ? -1 : source === 'classifier' ? (preds.find((x) => x.label === species)?.score ?? 0) : 0;
    const id = await createPlant({
      nickname: nickname.trim() || (commonName(name)?.split(',')[0] ?? name),
      species: name,
      confidence: conf,
      location,
      cover_uri: photo,
    });
    router.replace({ pathname: '/plant/[id]', params: { id: String(id), first: analyze ? '1' : '0' } });
  };

  const level = confidenceLevel(preds[0]?.score ?? 0);
  const calibrated = info?.calibrated ?? true;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={[s.pad, { paddingBottom: 48 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={busy ? undefined : take}>
          {photo ? (
            <Image source={{ uri: photo }} style={s.photo} />
          ) : (
            <View style={[s.photo, s.placeholder, { borderColor: t.border, backgroundColor: t.card }]}>
              <Text style={{ fontSize: 48 }}>📷</Text>
              <Text style={{ color: t.muted }}>Toca para hacer o elegir una foto</Text>
            </View>
          )}
          {busy ? (
            <View style={s.overlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={{ color: '#fff', marginTop: 8 }}>Identificando…</Text>
            </View>
          ) : null}
        </Pressable>
        {framing ? <PlantCropper photo={framing} onDone={identify} onCancel={() => setFraming(null)} /> : null}
        {photo ? <Button title="Cambiar foto" kind="soft" onPress={take} disabled={busy} /> : <Button title="Hacer o elegir foto" onPress={take} disabled={busy} />}

        {preds.length > 0 && (
          <>
            {canAsk && (asking || second) ? (
              <Pressable disabled={!second} onPress={() => second && choose(second.species, isKnownSpecies(second.species) ? 'user' : 'assistant')}>
                <Card style={{ gap: 4, backgroundColor: t.primarySoft, borderColor: species === second?.species ? t.primary : t.border, borderWidth: species === second?.species ? 2 : 1 }}>
                  <Text style={{ color: t.muted, fontWeight: '600' }}>Según el asistente (toca para elegirla)</Text>
                  {second && !isKnownSpecies(second.species) ? (
                    <Text style={{ color: t.warn }}>Nombre sin verificar: no está en el catálogo y puede ser inventado.</Text>
                  ) : null}
                  {second ? (
                    <Text style={{ color: t.text, fontSize: 16 }}>
                      {commonName(second.species)?.split(',')[0] ?? ''} <Text style={{ fontStyle: 'italic' }}>{second.species}</Text>
                    </Text>
                  ) : (
                    <View style={s.predRow}>
                      <ActivityIndicator color={t.primary} />
                      <Text style={{ color: t.text }}>Mirando la foto… puede tardar un minuto</Text>
                    </View>
                  )}
                </Card>
              </Pressable>
            ) : null}

            <Text style={[s.label, { color: t.text }]}>¿Es alguna de estas?</Text>
            {preds.map((p) => (
              <Pressable key={p.label} onPress={() => choose(p.label, 'classifier')}>
                <Card style={{ borderColor: species === p.label ? t.primary : t.border, borderWidth: species === p.label ? 2 : 1, gap: 6 }}>
                  <View style={s.predRow}>
                    <View style={{ flex: 1 }}>
                      {commonName(p.label) ? (
                        <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{commonName(p.label)!.split(',')[0]}</Text>
                      ) : null}
                      <Text style={{ color: commonName(p.label) ? t.muted : t.text, fontStyle: 'italic', fontSize: commonName(p.label) ? 14 : 16 }}>{p.label}</Text>
                    </View>
                    <Text style={{ color: t.muted, fontWeight: '600' }}>{Math.round(p.score * 100)} %</Text>
                  </View>
                  <View style={[s.bar, { backgroundColor: t.border }]}>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: t.primary, width: `${Math.max(2, Math.round(p.score * 100))}%` }} />
                  </View>
                </Card>
              </Pressable>
            ))}
            {info?.notice ? <Text style={{ color: t.warn }}>{info.notice}</Text> : null}
            {source === 'classifier' && !calibrated && (
              <Text style={{ color: t.warn }}>
                La confianza la calcula {info?.source === 'plantnet' ? 'Pl@ntNet' : 'el servidor del PC'} y no la hemos medido: compara siempre la foto con tu planta antes de guardar.
              </Text>
            )}
            {source === 'classifier' && calibrated && level === 'low' && (
              <Text style={{ color: t.warn }}>
                No estoy seguro: puede que no sea ninguna de estas, o que esta planta no esté en el catálogo. Prueba con la planta más de cerca y buena luz, o escribe la especie abajo si la conoces.
              </Text>
            )}
            {source === 'classifier' && calibrated && level === 'medium' && (
              <Text style={{ color: t.warn }}>Confianza media: compara la foto con la planta y revisa también las otras opciones antes de guardar.</Text>
            )}

            <Text style={[s.label, { color: t.text }]}>¿No es ninguna? Busca por nombre</Text>
            <TextInput value={species} onChangeText={(v) => choose(v, 'user')} style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]} placeholderTextColor={t.muted} />
            {source === 'user' &&
              !preds.some((x) => x.label === species) &&
              searchSpecies(species)
                .filter((x) => x !== species)
                .map((x) => (
                  <Pressable key={x} onPress={() => choose(x, 'user')}>
                    <Card>
                      <Text style={{ color: t.text }}>
                        {commonName(x) ? `${commonName(x)} · ` : ''}
                        <Text style={{ fontStyle: 'italic' }}>{x}</Text>
                      </Text>
                    </Card>
                  </Pressable>
                ))}

            <Text style={[s.label, { color: t.text }]}>Apodo (opcional)</Text>
            <TextInput value={nickname} onChangeText={setNickname} placeholder="Ej.: La del salón" placeholderTextColor={t.muted} style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]} />

            <Text style={[s.label, { color: t.text }]}>Ubicación</Text>
            <View style={s.chips}>
              {LOCATIONS.map((l) => (
                <Pressable key={l} onPress={() => setLocation(l)} style={[s.chip, { borderColor: t.border, backgroundColor: location === l ? t.primary : t.card }]}>
                  <Text style={{ color: location === l ? t.onPrimary : t.text }}>{l}</Text>
                </Pressable>
              ))}
            </View>

            <Button title="Guardar y analizar su estado" onPress={() => save(true)} disabled={busy} style={{ marginTop: 8 }} />
            <Button title="Solo guardar" kind="soft" onPress={() => save(false)} disabled={busy} />
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>
              La identificación automática puede equivocarse. No consumas ni des a mascotas ninguna planta basándote solo en esta app.
            </Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  pad: { padding: 16, gap: 12, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  title: { fontSize: 20, fontWeight: '700' },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  predRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
});
