import { Message } from "../types/Message";

export const MAX_MESSAGE_LENGTH = 2000; // the server rejects anything longer

export const toExpiredPlaceholder = (m: Message): Message => ({
  _id: m._id,
  clientId: m.clientId,
  sender: m.sender,
  receiver: m.receiver,
  sendAt: m.sendAt,
  type: 'text',
  content: '',
  expired: true,
});

// crypto.randomUUID only exists on https/localhost, so fall back when testing over a LAN IP
export const createClientId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const CLOUDINARY_PREFIX = 'https://res.cloudinary.com/';
// older uploads, from before the move to Cloudinary
const OLD_S3_PREFIX = 'https://odin-blog-bucket.s3.eu-north-1';
// pictures stored by our own backend in local upload mode, on whatever address it ran at
const LOCAL_UPLOAD_URL = /^https?:\/\/[^/]+\/uploads\/[\w.-]+\.(jpe?g|png|webp)$/i;

export const isImageUrl = (text: string): boolean =>
  text.startsWith(CLOUDINARY_PREFIX) || text.startsWith(OLD_S3_PREFIX) || LOCAL_UPLOAD_URL.test(text);

// Cloudinary resizes on the fly when the size is written into the link, so the app asks
// for a copy no bigger than it shows instead of the full-size original (much faster on phones).
// q_auto/f_auto let Cloudinary pick the quality and the lightest format the browser supports.
const SIZES = {
  chat: 'c_limit,w_800,h_800,q_auto,f_auto', // photo in a message bubble
  full: 'c_limit,w_1600,h_1600,q_auto,f_auto', // photo opened full screen
  avatar: 'c_fill,g_face,w_96,h_96,q_auto,f_auto', // small round profile picture
  avatarLarge: 'c_fill,g_face,w_320,h_320,q_auto,f_auto', // profile page
  blur: 'c_limit,w_32,h_32,e_blur:200,q_auto:low,f_auto', // ~600 bytes, shown while a photo loads
} as const;

export const sizedImageUrl = (url: string | undefined, size: keyof typeof SIZES): string => {
  if (!url || !url.startsWith(CLOUDINARY_PREFIX) || !url.includes('/image/upload/')) return url ?? '';
  // older messages saved a HEIC link, which only Safari can show; .jpg makes Cloudinary convert it
  const fixed = url.replace(/\.hei[cf]$/i, '.jpg');
  return fixed.replace('/image/upload/', `/image/upload/${SIZES[size]}/`);
};

// A tiny blurred copy shown instantly while the real photo loads (like Telegram).
// Only Cloudinary can make one; pictures stored on our own server get none.
export const blurredImageUrl = (url: string): string | null =>
  url.startsWith(CLOUDINARY_PREFIX) && url.includes('/image/upload/') ? sizedImageUrl(url, 'blur') : null;

// shorthand for profile pictures
export const avatarUrl = (url: string | undefined, large = false): string =>
  sizedImageUrl(url, large ? 'avatarLarge' : 'avatar');

// text shown under a name in the chat list
export const lastMessagePreview = (text: string | undefined, maxLength = 30): string => {
  if (!text) return '';
  if (isImageUrl(text)) return 'Image';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};
