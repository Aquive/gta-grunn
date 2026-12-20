// Video-opname (src/videoRec.js): pure hulpjes zonder DOM.

/** Voorkeursvolgorde: mp4 (H.264, speelt overal af) en anders webm. */
export const VIDEO_TYPES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

/** Eerste type dat de browser kan opnemen (`isSupported` = MediaRecorder.isTypeSupported), of '' (browserkeuze). */
export function pickVideoType(isSupported) {
  for (const t of VIDEO_TYPES) { try { if (isSupported(t)) return t; } catch { /* ongeldig type */ } }
  return '';
}

/** Bestandsextensie bij een mime-type. */
export const videoExt = (type) => (/mp4/.test(type) ? 'mp4' : 'webm');

/** Bestandsnaam met datum en tijd: gta-grunn-2026-12-20-1342.mp4 */
export function videoName(date, type) {
  const p = (n) => String(n).padStart(2, '0');
  return `gta-grunn-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}.${videoExt(type)}`;
}

/** Klokje voor de REC-indicator: m:ss. */
export function fmtRec(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Bitrate (bit/s) naar beeldgrootte: ~0,1 bit per pixel per frame, tussen 2,5 en 8 Mbit/s (1 min 1080p ≈ 50 MB). */
export function videoBitrate(w, h, fps = 30) {
  return Math.round(Math.min(8e6, Math.max(2.5e6, w * h * fps * 0.1)));
}

/** Langste opname (s): daarna stopt hij vanzelf en downloadt hij. */
export const MAX_SECONDS = 300;

/** Codeermaat voor H.264: even breedte/hoogte, binnen maxW × maxH (1080p; WhatsApp-vriendelijk, hardware-encoders). */
export function encodeSize(w, h, maxW = 1920, maxH = 1080) {
  const k = Math.min(1, maxW / Math.max(1, w), maxH / Math.max(1, h));
  const even = (v) => Math.max(2, Math.floor((v * k) / 2) * 2);
  return { width: even(w), height: even(h) };
}

/** H.264-profielen om te proberen (High, Main, Baseline): telefoons en WhatsApp spelen ze alle drie af. */
export const AVC_PROFILES = ['6400', '4d00', '4200'];

/** H.264-niveau (hex) dat de beeldmaat aankan: 4.0 tot 8192 macroblokken (1080p), anders 5.1. */
export function avcLevel(w, h) {
  const mbs = Math.ceil(w / 16) * Math.ceil(h / 16);
  return mbs <= 8192 ? '28' : '33';
}

/** Codec-strings voor deze maat, in voorkeursvolgorde. */
export const avcCodecs = (w, h) => AVC_PROFILES.map((p) => `avc1.${p}${avcLevel(w, h)}`);

/** Sleutelbeeld om de `every` seconden (zoeken/knippen in de video gaat dan vlot). */
export const isKeyFrame = (frameNo, fps = 30, every = 2) => frameNo % Math.round(fps * every) === 0;
