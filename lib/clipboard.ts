import * as Clipboard from 'expo-clipboard';

export async function copyText(text: string) {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}
