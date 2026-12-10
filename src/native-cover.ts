// RemNote renders uploaded attachments in the main editor when their URLs cannot
// be loaded from the plugin iframe. Style that preview in the host as well.
export const NATIVE_COVER_CLASS = 'codex-gallery-native-cover';

export const NATIVE_COVER_CSS = `
.${NATIVE_COVER_CLASS} {
  pointer-events: none;
  overflow: hidden !important;
}
.${NATIVE_COVER_CLASS} :has(img) {
  display: block !important;
  position: static !important;
  transform: none !important;
  overflow: visible !important;
}
.${NATIVE_COVER_CLASS} img {
  position: absolute !important;
  inset: 0 !important;
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  margin: 0 !important;
  object-fit: fill !important;
}
.${NATIVE_COVER_CLASS}--cover img { object-fit: cover !important; }
.${NATIVE_COVER_CLASS}--contain img { object-fit: contain !important; }
.${NATIVE_COVER_CLASS}--fill img { object-fit: fill !important; }
`;
