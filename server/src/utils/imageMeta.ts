export type ImageFormat = 'jpeg' | 'png';

export interface ImageMeta {
  format: ImageFormat;
  mimeType: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Larges side the canvas can handle without freezing a phone. */
export const MAX_IMAGE_SIDE = 12_000;

function jpegSize(buffer: Buffer): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === undefined) return null;
    // Standalone markers carry no length field.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    // SOF0-SOF15 hold the frame size; C4 (Huffman), C8 (reserved) and CC (arithmetic) do not.
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

/**
 * Reads the real format and size from the file bytes.
 * The browser supplied MIME type can lie, so this is the check that decides.
 */
export function readImageMeta(buffer: Buffer): ImageMeta | null {
  if (buffer.length >= 24 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    // IHDR is always the first chunk: width at byte 16 and height at byte 20, big endian.
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (!width || !height) return null;
    return { format: 'png', mimeType: 'image/png', width, height };
  }

  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    const size = jpegSize(buffer);
    if (!size || !size.width || !size.height) return null;
    return { format: 'jpeg', mimeType: 'image/jpeg', ...size };
  }

  return null;
}

export function isSensibleSize(meta: ImageMeta): boolean {
  return meta.width <= MAX_IMAGE_SIDE && meta.height <= MAX_IMAGE_SIDE;
}
