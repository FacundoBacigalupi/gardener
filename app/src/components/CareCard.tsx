import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { careSheet } from '../lib/care';
import { useTheme } from '../lib/theme';
import { Card } from './ui';

/** Ficha de cuidados plegable. No muestra nada si no tenemos datos de esa planta. */
export function CareCard({ species, doubtful }: { species: string; doubtful: boolean }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const care = careSheet(species);
  if (!care) return null;

  const rows = [
    ['☀️ Luz', care.light],
    ['💧 Riego', care.water],
    ['🪴 Sustrato', care.soil],
    ['🌡️ Temperatura', care.temp],
  ];
  return (
    <Card style={{ gap: 8 }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Ficha de cuidados {open ? '▲' : '▼'}</Text>
      </Pressable>
      {open ? (
        <View style={{ gap: 8 }}>
          {doubtful ? <Text style={{ color: t.warn }}>La especie no es segura: comprueba que sea tu planta.</Text> : null}
          {rows.map(([label, value]) => (
            <Text key={label} style={{ color: t.text }}>
              <Text style={{ fontWeight: '600' }}>{label}: </Text>
              {value}
            </Text>
          ))}
          <Text style={{ color: t.text, fontWeight: '600' }}>Problemas habituales</Text>
          {care.problems.map((p) => (
            <Text key={p} style={{ color: t.text }}>
              • {p}
            </Text>
          ))}
          <Text style={{ color: t.muted, fontSize: 12 }}>Guía general orientativa, no revisada por un especialista.</Text>
        </View>
      ) : null}
    </Card>
  );
}
