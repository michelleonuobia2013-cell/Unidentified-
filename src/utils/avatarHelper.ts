export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export const PRESET_AVATARS: AvatarPreset[] = [
  { id: 'michelle', label: 'Michelle Portrait', url: '/assets/brand/michelle-avatar.png' },
  { id: 'creator', label: 'Studio Creator', url: '/assets/brand/tiktok-creator.png' },
  { id: 'horizon', label: 'Golden Horizon', url: '/assets/brand/insta-sunset.png' },
  { id: 'skyline', label: 'Night Skyline', url: '/assets/brand/skyline-banner.png' },
  { id: 'supercar', label: 'Apex GT', url: '/assets/brand/supercar-showcase.png' },
  { id: 'emblem', label: 'UNIDENTIFIED U', url: '/assets/brand/unidentified-logo-icon.png' },
];

export function isValidAvatarUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/brand/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 600_000;
  }
  return false;
}

export async function resizeImageFileToDataUrl(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode selected image.'));
    el.src = rawDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  const minDim = Math.min(img.width, img.height);
  const sx = (img.width - minDim) / 2;
  const sy = (img.height - minDim) / 2;
  ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

  return canvas.toDataURL('image/jpeg', 0.85);
}
