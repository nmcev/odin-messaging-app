import { useEffect, useState } from 'react';

// Keep this plain image/*: with it, iPhones convert HEIC photos to JPEG before handing
// them to the page. Listing .heic/.heif here makes iOS pass the original HEIC instead.
export const IMAGE_ACCEPT = 'image/*';

// a picture that still isn't ready after this long is treated as unreadable
const PREPARE_TIMEOUT_MS = 30000;

export const isHeic = (file: File) =>
  /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);

type Drawable = { source: CanvasImageSource; width: number; height: number; close?: () => void };

// the browser's own decoder: handles JPEG/PNG/WebP everywhere, and HEIC in Safari
const decodeNative = (blob: Blob): Promise<Drawable> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file is not a supported image.'));
    };
    img.src = url;
  });

// Chrome/Firefox can't read HEIC, so decode it with heic-to. It is large,
// so it's only downloaded when someone actually picks a HEIC file.
const decodeHeic = async (file: File): Promise<Drawable> => {
  try {
    return await decodeNative(file); // instant in Safari
  } catch {
    const { heicTo } = await import('heic-to');
    const bitmap = await heicTo({ blob: file, type: 'bitmap' });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  }
};

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

interface Converted {
  file: File;
  width: number;
  height: number;
}

const convert = async (file: File, maxSide: number): Promise<Converted> => {
  const image = isHeic(file) ? await decodeHeic(file) : await decodeNative(file);

  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image.');
  ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height);
  image.close?.();

  // WebP keeps PNG transparency; browsers that can't encode it return PNG, so fall back to JPEG
  let blob = await canvasToBlob(canvas, 'image/webp', 0.85);
  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.85);
  }
  if (!blob) throw new Error('Could not process the image.');

  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const name = file.name.replace(/\.[^.]+$/, '') || 'image';
  return {
    file: new File([blob], `${name}.${ext}`, { type: blob.type }),
    width: canvas.width,
    height: canvas.height,
  };
};

/**
 * Turn any picked picture (including HEIC) into a small JPEG/WebP the server accepts,
 * no larger than `maxSide` pixels on its longest side. Phone photos shrink from
 * several MB to a few hundred KB, so uploads are much faster.
 * Rejects if the picture can't be read or takes longer than PREPARE_TIMEOUT_MS.
 */
export const prepareImage = (file: File, maxSide: number): Promise<Converted> => {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Processing the image took too long.')), PREPARE_TIMEOUT_MS);
  });
  return Promise.race([convert(file, maxSide), timeout]).finally(() => clearTimeout(timer));
};

export interface PreparedImage {
  file: File;
  // false when the browser couldn't read the picture and the original is sent as-is
  canPreview: boolean;
  // pixel size of the picture that will be sent; unknown when the original is sent as-is.
  // Sent with the message so chats can reserve the right space before the photo loads.
  width?: number;
  height?: number;
}

/**
 * prepareImage, but a HEIC the browser can't convert is still sent: the server
 * accepts HEIC and converts it itself, there's just no preview.
 */
export const prepareForUpload = async (file: File, maxSide: number): Promise<PreparedImage> => {
  try {
    return { ...(await prepareImage(file, maxSide)), canPreview: true };
  } catch (error) {
    if (!isHeic(file)) throw error;
    console.warn('Could not convert HEIC in the browser, uploading the original:', error);
    return { file, canPreview: false };
  }
};

// An object URL for showing a local file, revoked when the file changes or the component unmounts.
// Created inside the effect so React StrictMode's mount/unmount/mount doesn't leave a revoked URL.
export const useObjectUrl = (blob: Blob | null): string | null => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
};
