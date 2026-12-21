const MAX_SIDE = 2000;

const KEEP_BYTES = 1.5 * 1024 * 1024;

const KEPT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * The screenshot as it goes by mail: a small JPEG, PNG or WebP unchanged
 * (sharp text), anything else as a JPEG at most `MAX_SIDE` px a side.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  try {
    const { width, height } = bitmap;

    if (
      KEPT_TYPES.has(file.type) &&
      file.size <= KEEP_BYTES &&
      Math.max(width, height) <= MAX_SIDE
    ) {
      return file;
    }

    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));

    const canvas = document.createElement('canvas');

    canvas.width = Math.round(width * scale);

    canvas.height = Math.round(height * scale);

    const ctx = canvas.getContext('2d')!;

    // A transparent PNG goes white rather than black in a JPEG.
    ctx.fillStyle = '#fff';

    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88),
    );

    if (!blob) {
      throw new Error('cannot encode the screenshot');
    }

    return blob;
  } finally {
    bitmap.close();
  }
}
