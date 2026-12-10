import { RNPlugin } from '@remnote/plugin-sdk';

export const OUTLINE_VISIBLE = 'codexGalerieZeilenSichtbar';
export const OUTLINE_VISIBLE_NAME = 'Galeriezeilen';
const GALLERY_FRAME = 'iframe[data-plugin-id="fc1404_gallery_view"][src*="widgetName=gallery"]';
export const HIDE_OUTLINE_CSS =
  `[data-rem-container-tags~="galerieblock"]:not([data-rem-container-tags~="galeriezeilen"])` +
  `:has(> [data-plugin-node-id] ${GALLERY_FRAME})` +
  ' > [data-node-id] { display: none !important; }';

export async function readGalleryOutline(plugin: RNPlugin, galleryId: string): Promise<boolean> {
  const gallery = await plugin.rem.findOne(galleryId);
  return (await gallery?.hasPowerup(OUTLINE_VISIBLE)) === true;
}

export async function setGalleryOutline(plugin: RNPlugin, galleryId: string, shown: boolean) {
  const [gallery, paneId] = await Promise.all([
    plugin.rem.findOne(galleryId),
    plugin.window.getFocusedPaneId(),
  ]);
  if (!gallery) throw new Error('Die Galerie ist nicht verfügbar.');
  const portalId = await plugin.window.getOpenPaneRemId(paneId);
  if (!portalId) throw new Error('Der RemNote-Editor ist nicht verfügbar.');

  // RemNote lays out outline rows by their collapse state, so collapsing the
  // gallery in the host also removes the space reserved for its children.
  await gallery.setIsCollapsed(!shown, portalId);
  const hasMarker = await gallery.hasPowerup(OUTLINE_VISIBLE);
  if (shown && !hasMarker) await gallery.addPowerup(OUTLINE_VISIBLE);
  if (!shown && hasMarker) {
    const marker = await plugin.powerup.getPowerupByCode(OUTLINE_VISIBLE);
    if (!marker) throw new Error('Das Powerup für die Galerieansicht ist nicht verfügbar.');
    await gallery.removeTag(marker._id, false);
  }
}
