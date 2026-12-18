import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface PickedImageAsset {
  uri: string;
  base64?: string | null;
}

export async function launchFromLibrary(options?: {
  allowVideo?: boolean;
  aspect?: [number, number];
  base64?: boolean;
}): Promise<PickedImageAsset | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission Needed', 'Please allow photo library access to pick saved files.');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: options?.allowVideo ? ['images', 'videos'] : ['images'],
    allowsEditing: true,
    aspect: options?.aspect || [4, 3],
    quality: 0.75,
    base64: Boolean(options?.base64),
  });

  if (result.canceled || !result.assets?.[0]) return null;
  return {
    uri: result.assets[0].uri,
    base64: result.assets[0].base64 ?? null,
  };
}

export async function launchFromCamera(options?: {
  aspect?: [number, number];
  base64?: boolean;
}): Promise<PickedImageAsset | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission Needed', 'Please allow camera access to capture a photo.');
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: options?.aspect || [4, 3],
    quality: 0.75,
    base64: Boolean(options?.base64),
  });

  if (result.canceled || !result.assets?.[0]) return null;
  return {
    uri: result.assets[0].uri,
    base64: result.assets[0].base64 ?? null,
  };
}

/**
 * Prompts the user with both Camera and Saved Files options when uploading an image.
 */
export function pickImageWithSourceChoice(options?: {
  allowVideo?: boolean;
  aspect?: [number, number];
  base64?: boolean;
}): Promise<PickedImageAsset | null> {
  if (Platform.OS === 'web') {
    return launchFromLibrary(options);
  }

  return new Promise((resolve) => {
    Alert.alert(
      'Upload Image',
      'Choose whether to take a new photo or select from saved files.',
      [
        {
          text: 'Camera',
          onPress: async () => {
            const asset = await launchFromCamera(options);
            resolve(asset);
          },
        },
        {
          text: 'Saved Files',
          onPress: async () => {
            const asset = await launchFromLibrary(options);
            resolve(asset);
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}
