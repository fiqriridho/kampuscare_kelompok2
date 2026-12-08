import { Platform } from "react-native";
import { File as ExpoFile } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const MAX_PHOTO_SIZE = 1024 * 1024;

export const compressPhoto = async (
  sourceUri: string,
  sourceWidth: number,
  sourceHeight: number
) => {
  if (
    !sourceUri ||
    !Number.isFinite(sourceWidth) ||
    sourceWidth <= 0 ||
    !Number.isFinite(sourceHeight) ||
    sourceHeight <= 0
  ) {
    throw new Error("Informasi foto tidak lengkap. Silakan pilih foto lain.");
  }

  let uri = sourceUri;
  let width = sourceWidth;
  let height = sourceHeight;
  const passes = [
    { width: 1600, quality: 0.7 },
    { width: 1200, quality: 0.6 },
    { width: 900, quality: 0.5 },
  ];

  for (const pass of passes) {
    const targetWidth = Math.min(pass.width, width);
    const targetHeight = Math.round((height * targetWidth) / width);
    const context = ImageManipulator.manipulate(uri, {
      maxWidth: targetWidth,
      maxHeight: targetHeight,
    });
    context.resize({ width: targetWidth });
    const image = await context.renderAsync();
    const result = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: pass.quality,
    });
    uri = result.uri;
    width = result.width;
    height = result.height;

    const size =
      Platform.OS === "web"
        ? (await (await fetch(uri)).blob()).size
        : new ExpoFile(uri).size;
    if (size <= MAX_PHOTO_SIZE) {
      return uri;
    }
  }

  throw new Error(
    "Ukuran foto masih lebih dari 1 MB setelah dikompres. Silakan ambil ulang foto."
  );
};
