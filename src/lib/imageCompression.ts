export const MAX_CLOUD_DATA_URL_LENGTH = 420_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image data'));
    img.src = src;
  });
}

function renderToJpegDataUrl(img: HTMLImageElement, maxDim: number, quality: number): string {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export async function ensureCloudSafeDataUrl(rawDataUrl: string, initialMaxDim = 920): Promise<string> {
  const trimmed = rawDataUrl.trim();
  if (!trimmed) return '';
  if (
    trimmed.length <= MAX_CLOUD_DATA_URL_LENGTH &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return trimmed;
  }

  const img = await loadImage(trimmed);
  const attempts: Array<[number, number]> = [
    [initialMaxDim, 0.82],
    [initialMaxDim, 0.72],
    [800, 0.68],
    [680, 0.62],
    [560, 0.56],
    [440, 0.5],
  ];
  for (const [dim, quality] of attempts) {
    const out = renderToJpegDataUrl(img, dim, quality);
    if (out.length <= MAX_CLOUD_DATA_URL_LENGTH) return out;
  }
  const fallback = renderToJpegDataUrl(img, 360, 0.45);
  if (fallback.length > MAX_CLOUD_DATA_URL_LENGTH) {
    throw new Error('Image could not be compressed under the cloud size limit.');
  }
  return fallback;
}

export async function compressImageToCloudDataUrl(file: File, maxDim = 920): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  return ensureCloudSafeDataUrl(raw, maxDim);
}
