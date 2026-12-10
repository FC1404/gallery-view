import {
  declareIndexPlugin, PropertyLocation, PropertyType, ReactRNPlugin, WidgetLocation,
} from '@remnote/plugin-sdk';
import { COVER, GALLERY, GALLERY_DOCUMENT } from '../gallery';
import { NATIVE_COVER_CSS } from '../native-cover';
import { HIDE_OUTLINE_CSS, OUTLINE_VISIBLE, OUTLINE_VISIBLE_NAME } from '../gallery-outline';

async function onActivate(plugin: ReactRNPlugin) {
  await plugin.app.registerPowerup({
    name: 'Galerieblock',
    code: GALLERY,
    description: 'Enthält eine Galerie mit eigenen Dokumenten.',
    options: { properties: [] },
  });
  await plugin.app.registerPowerup({
    name: 'Galeriedokument',
    code: GALLERY_DOCUMENT,
    description: 'Stellt das Cover eines Galeriedokuments bereit.',
    options: {
      slots: [{
        code: COVER,
        name: 'Cover',
        propertyType: PropertyType.IMAGE,
        propertyLocation: PropertyLocation.ONLY_DOCUMENT,
      }],
    },
  });
  await plugin.app.registerPowerup({
    name: OUTLINE_VISIBLE_NAME,
    code: OUTLINE_VISIBLE,
    description: 'Merkt sich, dass die Dokumentzeilen einer Galerie sichtbar sind.',
    options: { properties: [] },
  });
  await plugin.app.registerCSS('codex-gallery-outline', HIDE_OUTLINE_CSS);
  await plugin.app.registerWidget('gallery', WidgetLocation.UnderRemEditor, {
    powerupFilter: GALLERY,
    dimensions: { width: '100%', height: 'auto' },
  });
  await plugin.app.registerCSS('codex-gallery-native-cover', NATIVE_COVER_CSS);
  await plugin.app.registerCommand({
    id: 'galerie-einfuegen',
    name: 'Galerie einfügen',
    keywords: 'galerie galery gallery bilder bildergalerie',
    quickCode: 'galery',
    description: 'Fügt eine leere Galerie an dieser Stelle ein.',
    action: async () => {
      try {
        const focused = await plugin.focus.getFocusedRem();
        if (!focused) {
          await plugin.app.toast('Setze den Cursor in eine Zeile im Dokument und wähle /galerie.');
          return;
        }
        const [isDocument, galleryTag] = await Promise.all([
          focused.isDocument(),
          plugin.powerup.getPowerupByCode(GALLERY),
        ]);
        if (!galleryTag) throw new Error('Das Galerie-Powerup fehlt.');

        const blank = (focused.text ?? []).every((part) =>
          typeof part === 'string' && !part.trim()
        );
        const useFocused = blank && !isDocument && !focused.children?.length &&
          !focused.backText?.length && !(await focused.hasPowerup(GALLERY));
        const parent = isDocument ? focused : await focused.getParentRem();
        let position = 0;
        if (!isDocument && parent) {
          const index = (parent.children ?? []).indexOf(focused._id);
          position = index < 0 ? (parent.children?.length ?? 0) : index + 1;
        }
        await plugin.app.transaction(async () => {
          const gallery = useFocused ? focused : await plugin.rem.createRem();
          if (!gallery) throw new Error('Der Galerieblock konnte nicht erstellt werden.');
          await gallery.setText(['Galerie']);
          if (!useFocused) await gallery.setParent(parent ?? focused, position);
          await gallery.addTag(galleryTag);
        });
      } catch (error) {
        console.error('Galerie konnte nicht eingefügt werden', error);
        await plugin.app.toast('Galerie konnte nicht eingefügt werden.');
      }
    },
  });
}

declareIndexPlugin(onActivate, async () => {});
