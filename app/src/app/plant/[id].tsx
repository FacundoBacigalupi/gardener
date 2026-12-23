import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CareCard } from '../../components/CareCard';
import { Card } from '../../components/ui';
import { isDoubtful } from '../../lib/confidence';
import { deletePlant, getPlant, listEntries, type Entry, type Plant } from '../../lib/db';
import { careSheet } from '../../lib/care';
import { commonName } from '../../lib/names';
import { familyOf, genusOf } from '../../lib/taxonomy';
import { plainText } from '../../lib/text';
import { useTheme } from '../../lib/theme';

export default function PlantScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plantId = Number(id);

  const [plant, setPlant] = useState<Plant | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void getPlant(plantId).then((p) => {
      setPlant(p);
      setLoaded(true);
    });
    // Conversations from earlier versions, when the app had a chat assistant: read only.
    void listEntries(plantId).then(setEntries);
  }, [plantId]);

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

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={[s.list, { paddingBottom: 24 + insets.bottom }]}>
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
      {plant ? (
        <>
          {plant.cover_uri ? <Image source={{ uri: plant.cover_uri }} style={s.cover} /> : null}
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

      {entries.length ? (
        <>
          <Text style={[s.heading, { color: t.text }]}>Conversaciones anteriores</Text>
          {entries.map((item) => {
            const mine = item.role === 'user';
            return (
              <View key={item.id} style={[s.bubble, mine ? s.right : s.left, { backgroundColor: mine ? t.bubbleUser : t.bubbleAi, borderColor: t.border, borderWidth: mine ? 0 : 1 }]}>
                {item.image_uri ? <Image source={{ uri: item.image_uri }} style={s.msgImg} /> : null}
                {item.text ? <Text style={{ color: mine ? t.bubbleUserText : t.text, fontSize: 15, lineHeight: 21 }}>{plainText(item.text)}</Text> : null}
              </View>
            );
          })}
        </>
      ) : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, gap: 8 },
  cover: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  heading: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  bubble: { maxWidth: '88%', borderRadius: 16, padding: 10, gap: 8 },
  left: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  right: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  msgImg: { width: 220, height: 220, borderRadius: 10 },
});
