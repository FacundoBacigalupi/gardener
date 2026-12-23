import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card } from '../../components/ui';
import { testServer } from '../../lib/identify';
import { saveIdentifier, saveSecret, useIdentifier, type Backend } from '../../lib/settings';
import { useTheme } from '../../lib/theme';

const BACKENDS: { id: Backend; label: string; description: string }[] = [
  { id: 'local', label: 'En este móvil', description: 'Sin conexión, sin cuentas y sin que la foto salga del móvil. Es el que ya viene incluido.' },
  { id: 'plantnet', label: 'Pl@ntNet (con tu clave)', description: 'Servicio de identificación de plantas. La foto se envía a my.plantnet.org. Plan gratuito: 500 al día.' },
  { id: 'server', label: 'Servidor en tu PC (Wi-Fi)', description: 'Un programa en tu PC, en la misma red Wi-Fi. La foto no sale de tu casa.' },
];

function Identifier() {
  const t = useTheme();
  const cfg = useIdentifier();
  const [testing, setTesting] = useState(false);
  // What is being typed; the saved secrets are never shown again, only their last characters.
  const [keyDraft, setKeyDraft] = useState('');
  const [tokenDraft, setTokenDraft] = useState('');
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const input = [s.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }];

  const hint = (v: string) => (v ? `Guardada (termina en …${v.slice(-3)})` : 'Sin guardar');
  const store = async (name: 'plantnetKey' | 'serverToken', value: string, clear: () => void) => {
    try {
      await saveSecret(name, value);
      clear();
    } catch (e: any) {
      Alert.alert('No se pudo guardar', String(e?.message ?? e));
    }
  };

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      let token = cfg.serverToken;
      if (tokenDraft.trim()) {
        await saveSecret('serverToken', tokenDraft);
        setTokenDraft('');
        token = tokenDraft.trim();
      }
      const model = await testServer(cfg.serverUrl, token);
      setResult({ ok: true, text: `Conectado. Modelo del servidor: ${model}.` });
    } catch (e: any) {
      setResult({ ok: false, text: String(e?.message ?? e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <Text style={[s.section, { color: t.text }]}>Identificador de plantas</Text>
      <Text style={{ color: t.muted, marginBottom: 4 }}>Si el elegido falla (sin conexión, sin cuota o PC apagado), responde el del móvil y la app te avisa.</Text>
      {BACKENDS.map((b) => {
        const sel = cfg.backend === b.id;
        return (
          <Card key={b.id} style={{ gap: 10, borderColor: sel ? t.primary : t.border, borderWidth: sel ? 2 : 1 }}>
            <Pressable onPress={() => saveIdentifier({ backend: b.id })} style={{ gap: 4 }}>
              <Text style={[s.h, { color: t.text }]}>
                {sel ? '◉ ' : '○ '}
                {b.label}
              </Text>
              <Text style={{ color: t.muted }}>{b.description}</Text>
            </Pressable>
            {b.id === 'plantnet' && sel ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: cfg.plantnetKey ? t.primary : t.muted, fontWeight: '600' }}>{hint(cfg.plantnetKey)}</Text>
                <TextInput
                  value={keyDraft}
                  onChangeText={setKeyDraft}
                  placeholder={cfg.plantnetKey ? 'Pega otra clave para cambiarla' : 'Pega aquí la clave de la API'}
                  placeholderTextColor={t.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                  style={input}
                />
                <Button title="Guardar clave" onPress={() => store('plantnetKey', keyDraft, () => setKeyDraft(''))} disabled={!keyDraft.trim()} />
                {cfg.plantnetKey ? <Button title="Borrar clave" kind="danger" onPress={() => store('plantnetKey', '', () => setKeyDraft(''))} /> : null}
                <Text style={{ color: t.muted, fontSize: 12 }}>
                  Se guarda cifrada en el almacén seguro del móvil. Pl@ntNet da una clave gratis al crear una cuenta en my.plantnet.org.
                </Text>
              </View>
            ) : null}
            {b.id === 'server' && sel ? (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={cfg.serverUrl}
                  onChangeText={(v) => saveIdentifier({ serverUrl: v })}
                  placeholder="Dirección, p. ej. 192.168.1.20:8765"
                  placeholderTextColor={t.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  style={input}
                />
                <Text style={{ color: cfg.serverToken ? t.primary : t.muted, fontWeight: '600' }}>Código: {hint(cfg.serverToken)}</Text>
                <TextInput
                  value={tokenDraft}
                  onChangeText={setTokenDraft}
                  placeholder={cfg.serverToken ? 'Escribe otro código para cambiarlo' : 'Código que muestra el servidor'}
                  placeholderTextColor={t.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={input}
                />
                <Button title={testing ? 'Probando…' : 'Guardar y probar conexión'} kind="soft" onPress={test} disabled={testing} />
                {result ? <Text style={{ color: result.ok ? t.primary : t.danger }}>{result.text}</Text> : null}
                <Text style={{ color: t.muted, fontSize: 12 }}>Arranca el servidor en el PC con «python scripts/serve.py» y copia la dirección y el código que imprime. El móvil y el PC deben estar en la misma red.</Text>
              </View>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}

export default function Settings() {
  const t = useTheme();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={[s.intro, { color: t.muted }]}>
        Por defecto todo funciona en tu móvil, sin cuentas ni claves: el identificador ya viene incluido. Si quieres, puedes identificar con otro servicio.
      </Text>

      <Identifier />

      <Text style={{ color: t.muted, fontSize: 12, marginTop: 8 }}>
        Identificación en el móvil: modelo Iris 9 de brunopaiva15, licencia CC BY 4.0 (huggingface.co/brunopaiva15/iris).
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pad: { padding: 16, gap: 12, paddingBottom: 40 },
  intro: { fontSize: 14, lineHeight: 20 },
  h: { fontSize: 17, fontWeight: '700' },
  section: { fontSize: 20, fontWeight: '700', marginTop: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
});
