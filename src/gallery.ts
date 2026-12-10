import { RICH_TEXT_ELEMENT_TYPE, RNPlugin, RichTextImageInterface } from '@remnote/plugin-sdk';

export const GALLERY = 'codexGalerieBlock';
export const GALLERY_DOCUMENT = 'codexGalerieDokument';
export const COVER = 'cover';

export interface GalleryEntry {
  id: string;
  title: string;
  cover?: RichTextImageInterface;
}

export async function readGallery(plugin: RNPlugin, galleryId: string): Promise<GalleryEntry[]> {
  const gallery = await plugin.rem.findOne(galleryId);
  if (!gallery) throw new Error('Die Galerie ist nicht verfügbar.');
  const children = await gallery.getChildrenRem();
  const entries = await Promise.all(children.map(async (child) => {
    if (!(await child.isDocument())) return undefined;
    const [title, cover] = await Promise.all([
      plugin.richText.toString(child.text ?? []),
      child.getPowerupPropertyAsRichText(GALLERY_DOCUMENT, COVER),
    ]);
    return {
      id: child._id,
      title: title.trim() || 'Ohne Titel',
      cover: cover?.find((part): part is RichTextImageInterface =>
        typeof part === 'object' && part.i === RICH_TEXT_ELEMENT_TYPE.IMAGE && !!part.url
      ),
    };
  }));
  return entries.filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
}

export async function createGalleryDocument(
  plugin: RNPlugin,
  galleryId: string,
  title: string,
  staged: (id: string) => void,
  pendingId?: string,
) {
  const name = title.trim();
  if (!name) throw new Error('Ein Titel ist erforderlich.');
  const [gallery, documentTag] = await Promise.all([
    plugin.rem.findOne(galleryId),
    plugin.powerup.getPowerupByCode(GALLERY_DOCUMENT),
  ]);
  if (!gallery || !documentTag || !(await gallery.hasPowerup(GALLERY))) {
    throw new Error('Die Galerie ist nicht verfügbar.');
  }
  // Create directly under the gallery. The index widget's transaction callback
  // is unavailable from a sandboxed gallery widget.
  const document = pendingId
    ? await plugin.rem.findOne(pendingId)
    : await plugin.rem.createSingleRemWithMarkdown('Neues Dokument', galleryId);
  if (!document) throw new Error('RemNote hat den neuen Eintrag nicht zurückgegeben.');
  staged(document._id);
  await document.setText([name]);
  if (!(await document.isDocument())) await document.setIsDocument(true);
  await document.addPowerup(GALLERY_DOCUMENT);
  const cover = await document.getPowerupPropertyAsRichText(GALLERY_DOCUMENT, COVER);
  if (!cover?.length) await document.setPowerupProperty(GALLERY_DOCUMENT, COVER, []);
  const parent = await document.getParentRem();
  if (parent?._id !== galleryId) await document.setParent(galleryId);
  return document._id;
}
