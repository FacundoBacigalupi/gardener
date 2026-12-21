import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Button, Card, ProgressBar } from '../../components/ui';
import { releaseAssistant } from '../../lib/assistant';
import {
  ASSISTANTS,
  cancelDownload,
  deleteFile,
  downloadMany,
  isGroupReady,
  refreshModelStatus,
  useModelState,
  type AssistantOption,
  type RemoteFile,
} from '../../lib/models';
import { isTooHeavy, ramLabel, recommendedAssistant } from '../../lib/device';
import { selectAssistant, useAssistantId } from '../../lib/settings';
import { useTheme } from '../../lib/theme';

function GroupStatus({ files, onDownload, onDelete }: { files: RemoteFile[]; onDownload: () => void; onDelete: () => void }) {
  const t = useTheme();
  const st = useModelState();
  const ready = isGroupReady(files, st);
  const active = files.filter((f) => st[f.key].status === 'downloading');
  const failed = files.find((f) => st[f.key].status === 'error');
  const total = files.reduce((n, f) => n + f.sizeMB, 0);
  const progress = files.reduce((n, f) => n + st[f.key].progress * f.sizeMB, 0) / total;

  if (active.length) {
    return (
      <View style={{ gap: 8 }}>
        <ProgressBar value={progress} />
        <Text style={{ color: t.muted }}>Descargando… {Math.round(progress * 100)} %</Text>
        <Button title="Cancelar" kind="soft" onPress={() => active.forEach(cancelDownload)} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      {failed ? <Text style={{ color: t.danger }}>{failed.filename}: {st[failed.key].error}</Text> : null}
      {ready ? (
        <Button title="Eliminar del dispositivo" kind="danger" onPress={onDelete} />
      ) : (
        <Button title={`Descargar (${total >= 1000 ? (total / 1000).toFixed(1) + ' GB' : Math.round(total) + ' MB'})`} onPress={onDownload} />
      )}
    </View>
  );
}

export default function Models() {
  const t = useTheme();
  const selected = useAssistantId();
  const st = useModelState();
  const recommended = recommendedAssistant();
  useFocusEffect(useCallback(() => refreshModelStatus(), []));

  /** Selecciona el asistente; si es demasiado pesado para este móvil, pide confirmación. */
  const pick = (a: AssistantOption, then?: () => void) => {
    const go = () => {
      selectAssistant(a.id);
      then?.();
    };
    if (!isTooHeavy(a)) return go();
    Alert.alert('Modelo pesado', `«${a.label}» pide más memoria de la que parece tener tu móvil (${ramLabel()}). Puede ir muy lento o cerrarse. ¿Continuar?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', onPress: go },
    ]);
  };

  const confirmDelete = (title: string, files: RemoteFile[], after?: () => void) =>
    Alert.alert(title, 'Se borrará del dispositivo. Podrás volver a descargarlo.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          after?.();
          files.forEach(deleteFile);
        },
      },
    ]);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.pad}>
      <Text style={[s.intro, { color: t.muted }]}>
        Todo funciona en tu móvil, sin cuentas ni claves. El identificador de plantas ya viene incluido; aquí descargas el asistente (una sola vez, mejor con Wi-Fi) y después funciona sin conexión.
      </Text>

      <Text style={[s.section, { color: t.text }]}>Asistente de jardinería</Text>
      <Text style={{ color: t.muted, marginBottom: 4 }}>Analiza el estado de tus plantas y conversa contigo. Tu móvil tiene {ramLabel()}: te recomendamos «{recommended.label}».</Text>

      {ASSISTANTS.map((a) => {
        const files = [a.model, a.mmproj];
        const ready = isGroupReady(files, st);
        const isSel = selected === a.id;
        return (
          <Card key={a.id} style={{ gap: 10, borderColor: isSel ? t.primary : t.border, borderWidth: isSel ? 2 : 1 }}>
            <Pressable onPress={() => pick(a)} style={{ gap: 4 }}>
              <Text style={[s.h, { color: t.text }]}>
                {isSel ? '◉ ' : '○ '}
                {a.label}
              </Text>
              <Text style={{ color: t.muted }}>{a.description}</Text>
              {a.id === recommended.id ? <Text style={{ color: t.primary, fontWeight: '600' }}>★ Recomendado para tu móvil</Text> : null}
              {isTooHeavy(a) ? <Text style={{ color: t.warn }}>Puede ir lento o cerrarse en este móvil.</Text> : null}
              {ready ? <Text style={{ color: t.primary, fontWeight: '600' }}>✓ Descargado</Text> : null}
            </Pressable>
            <GroupStatus
              files={files}
              onDownload={() => pick(a, () => void downloadMany(files))}
              onDelete={() => confirmDelete(`Eliminar ${a.label}`, files, () => void releaseAssistant())}
            />
          </Card>
        );
      })}

      <Text style={{ color: t.muted, fontSize: 12, marginTop: 8 }}>
        Identificación de plantas: modelo Iris 9 de brunopaiva15, licencia CC BY 4.0 (huggingface.co/brunopaiva15/iris).
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pad: { padding: 16, gap: 12, paddingBottom: 40 },
  intro: { fontSize: 14, lineHeight: 20 },
  h: { fontSize: 17, fontWeight: '700' },
  section: { fontSize: 20, fontWeight: '700', marginTop: 12 },
});
