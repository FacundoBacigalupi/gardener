import { useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card } from '../components/ui';
import { classifyPlant, type Prediction } from '../lib/classifier';
import { createPlant } from '../lib/db';
import { savePhoto } from '../lib/images';
import { commonName } from '../lib/names';
import { askPhoto } from '../lib/picker';
import { useTheme } from '../lib/theme';

const LOCATIONS = ['Interior', 'Exterior', 'Terraza / balcón', 'Invernadero'];

export default function NewPlant() {
  const t = useTheme();

  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [sel, setSel] = useState(0);
  const [species, setSpecies] = useState('');
  const [nickname, setNickname] = useState('');
  const [location, setLocation] = useState(LOCATIONS[0]);

  const take = async () => {
    const uri = await askPhoto();
    if (!uri) return;
    setBusy(true);
    try {
      const saved = await savePhoto(uri);
      setPhoto(saved);
      const p = await classifyPlant(saved, 3);
      setPreds(p);
      setSel(0);
      setSpecies(p[0]?.label ?? '');
    } catch (e: any) {
      Alert.alert('No se pudo identificar', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const choose = (i: number) => {
    setSel(i);
    setSpecies(preds[i].label);
  };

  const save = async () => {
    if (!photo) return;
    const name = species.trim() || 'Planta sin identificar';
    const conf = species.trim() === preds[sel]?.label ? preds[sel].score : 0;
    const id = await createPlant({
      nickname: nickname.trim() || (commonName(name)?.split(',')[0] ?? name),
      species: name,
      confidence: conf,
      location,
      cover_uri: photo,
    });
    router.replace({ pathname: '/plant/[id]', params: { id: String(id), first: '1' } });
  };

  const top = preds[sel]?.score ?? 0;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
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
        {photo ? <Button title="Cambiar foto" kind="soft" onPress={take} disabled={busy} /> : <Button title="Hacer o elegir foto" onPress={take} disabled={busy} />}

        {preds.length > 0 && (
          <>
            <Text style={[s.label, { color: t.text }]}>¿Es alguna de estas?</Text>
            {preds.map((p, i) => (
              <Pressable key={p.label} onPress={() => choose(i)}>
                <Card style={{ borderColor: sel === i ? t.primary : t.border, borderWidth: sel === i ? 2 : 1, gap: 6 }}>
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
            {top < 0.4 && (
              <Text style={{ color: t.warn }}>
                Confianza baja. Prueba con otra foto (hoja y flor de cerca, buena luz) o escribe la especie abajo si la conoces.
              </Text>
            )}

            <Text style={[s.label, { color: t.text }]}>Especie</Text>
            <TextInput value={species} onChangeText={setSpecies} style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]} placeholderTextColor={t.muted} />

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

            <Button title="Guardar y analizar su estado" onPress={save} disabled={busy} style={{ marginTop: 8 }} />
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
