import { useCallback, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card } from '../../components/ui';
import { listPlants, type Plant } from '../../lib/db';
import { commonName } from '../../lib/names';
import { plainText } from '../../lib/text';
import { useTheme } from '../../lib/theme';

type Row = Plant & { last_text: string | null };

export default function Home() {
  const t = useTheme();
  const [plants, setPlants] = useState<Row[]>([]);

  useFocusEffect(
    useCallback(() => {
      void listPlants().then(setPlants);
    }, []),
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        data={plants}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={s.list}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{ fontSize: 56 }}>🪴</Text>
            <Text style={[s.emptyTitle, { color: t.text }]}>Aún no tienes plantas</Text>
            <Text style={{ color: t.muted, textAlign: 'center' }}>Hazle una foto a una planta y te diré cuál es y cómo está.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/plant/${item.id}`)}>
            <Card style={s.row}>
              {item.cover_uri ? (
                <Image source={{ uri: item.cover_uri }} style={s.thumb} />
              ) : (
                <View style={[s.thumb, { backgroundColor: t.primarySoft }]} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                  {item.nickname}
                </Text>
                <Text style={{ color: t.muted, fontStyle: 'italic' }} numberOfLines={1}>
                  {commonName(item.species) ? `${commonName(item.species)!.split(',')[0]} · ` : ''}
                  {item.species}
                </Text>
                {item.last_text ? (
                  <Text style={{ color: t.muted, marginTop: 4 }} numberOfLines={2}>
                    {plainText(item.last_text)}
                  </Text>
                ) : null}
              </View>
            </Card>
          </Pressable>
        )}
      />
      <View style={s.fab}>
        <Button title="＋ Añadir planta" onPress={() => router.push('/new')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  list: { padding: 16, gap: 12, paddingBottom: 100, flexGrow: 1 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: 12 },
  name: { fontSize: 18, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingTop: 80, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  fab: { position: 'absolute', left: 16, right: 16, bottom: 16 },
});
