import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/** Where the photo comes from: taken live with the camera, or an existing image from the gallery / files. */
export type PhotoSource = 'camera' | 'library';

export type PhotoSelection =
  | { status: 'selected'; uri: string }
  | { status: 'cancelled' }
  | { status: 'denied'; source: PhotoSource }
  /** The device has no usable camera (e.g. a lab PC or an emulator without one). */
  | { status: 'camera-unavailable' };

const PHOTO_QUALITY = 0.7;
/** Longest side of the photo kept on web, so it fits comfortably in browser storage. */
const WEB_PHOTO_MAX_SIDE = 512;

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: PHOTO_QUALITY,
};

/**
 * On web the picker answers a `blob:` URL that dies when the page reloads; the photo is redrawn,
 * scaled down, as a `data:` URL so it survives like a native file does.
 */
async function toPersistentWebUri(blobUri: string): Promise<string> {
  const image = new window.Image();
  image.src = blobUri;
  await image.decode();
  const scale = Math.min(1, WEB_PHOTO_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(blobUri);
  return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
}

async function toSelection(result: ImagePicker.ImagePickerResult): Promise<PhotoSelection> {
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { status: 'cancelled' };
  const uri = Platform.OS === 'web' && asset.uri.startsWith('blob:') ? await toPersistentWebUri(asset.uri) : asset.uri;
  return { status: 'selected', uri };
}

async function pickFromLibrary(): Promise<PhotoSelection> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { status: 'denied', source: 'library' };
  return toSelection(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
}

async function takeWithCamera(): Promise<PhotoSelection> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { status: 'denied', source: 'camera' };
    return await toSelection(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  } catch {
    // No camera hardware (or it is busy): the screen offers the file option instead.
    return { status: 'camera-unavailable' };
  }
}

/**
 * Asks for the needed permission only when the user taps the button and opens the camera or the
 * gallery / file picker. Denials and a missing camera come back as results the screen can explain.
 */
export async function selectProfilePhoto(source: PhotoSource = 'library'): Promise<PhotoSelection> {
  return source === 'camera' ? takeWithCamera() : pickFromLibrary();
}
