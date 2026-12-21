import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export async function pickPhoto(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso de cámara', 'Activa el permiso de cámara en los ajustes para hacer fotos.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
      ]);
      return null;
    }
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
  const res =
    source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  return res.canceled ? null : res.assets[0].uri;
}

/** Pregunta cámara/galería y devuelve la URI elegida. */
export function askPhoto(): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.alert(
      'Añadir foto',
      undefined,
      [
        { text: 'Cámara', onPress: () => pickPhoto('camera').then(resolve, () => resolve(null)) },
        { text: 'Galería', onPress: () => pickPhoto('library').then(resolve, () => resolve(null)) },
        { text: 'Cancelar', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}
