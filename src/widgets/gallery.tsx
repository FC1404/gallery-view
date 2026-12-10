import {
  renderWidget, RichText, usePlugin, useRunAsync, useTrackerPlugin, WidgetLocation,
} from '@remnote/plugin-sdk';
import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createGalleryDocument, GalleryEntry, readGallery } from '../gallery';
import { readGalleryOutline, setGalleryOutline } from '../gallery-outline';
import { NATIVE_COVER_CLASS } from '../native-cover';
import '../style.css';

type CoverFormat = 'fill' | 'contain' | 'cover';
const COVER_FORMATS: CoverFormat[] = ['fill', 'contain', 'cover'];
const COVER_FORMAT_STORAGE_KEY = 'codex-gallery-cover-formats';
const GALLERY_TITLE_STORAGE_KEY = 'codex-gallery-titles';
const TITLES_HIDDEN_STORAGE_KEY = 'codex-gallery-titles-hidden';
const GALLERY_LOCKED_STORAGE_KEY = 'codex-gallery-locked';

function NativeCover({ cover, format }: { cover: NonNullable<GalleryEntry['cover']>; format: CoverFormat }) {
  const frame = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    function measure() {
      if (!node) return;
      const { width, height } = node.getBoundingClientRect();
      const next = { width: Math.floor(width), height: Math.floor(height) };
      setSize((current) => current?.width === next.width && current.height === next.height
        ? current : next);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <span ref={frame} className="gallery-native-frame">
      {size && size.width > 0 && size.height > 0 &&
        <RichText text={[{ ...cover, width: undefined, height: undefined, percent: 100 }]}
          className={`${NATIVE_COVER_CLASS} ${NATIVE_COVER_CLASS}--${format}`}
          width={size.width} height={size.height} />}
    </span>
  );
}

function Cover({ cover, format }: Pick<GalleryEntry, 'cover'> & { format: CoverFormat }) {
  const [useNativeImage, setUseNativeImage] = useState(false);
  if (!cover) return <span className="cover-placeholder">Ohne Cover</span>;
  if (useNativeImage || !/^(https?:|blob:|data:image\/)/i.test(cover.url)) {
    return <NativeCover cover={cover} format={format} />;
  }
  return <img src={cover.url} alt="" draggable={false} style={{ objectFit: format }} onError={() => setUseNativeImage(true)} />;
}

function OutlineIcon({ shown }: { shown: boolean }) {
  return shown ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function TitleVisibilityIcon({ hidden }: { hidden: boolean }) {
  return hidden ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="4 7 4 4 20 4 20 7" />
      <line x1="9" y1="20" x2="15" y2="20" />
      <line x1="12" y1="4" x2="12" y2="20" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="4 7 4 4 20 4 20 7" />
      <line x1="9" y1="20" x2="15" y2="20" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="3" y1="3" x2="21" y2="21" />
    </svg>
  );
}

function LockIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function Gallery({ galleryId }: { galleryId: string }) {
  const plugin = usePlugin();
  const [refresh, setRefresh] = useState(0);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [outlineShown, setOutlineShown] = useState(false);
  const [changingOutline, setChangingOutline] = useState(true);
  const [formats, setFormats] = useState<Record<string, CoverFormat>>({});
  const [openMenuId, setOpenMenuId] = useState<string>();
  const [formatMenuOpen, setFormatMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lockMenuOpen, setLockMenuOpen] = useState(false);
  const [titlesHidden, setTitlesHidden] = useState(false);
  const [locked, setLocked] = useState(false);
  const [galleryTitle, setGalleryTitle] = useState('Galerie');
  const [editingTitle, setEditingTitle] = useState(false);
  const [galleryTitleDraft, setGalleryTitleDraft] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const pending = useRef(false);
  const pendingDocumentId = useRef<string>();
  const addButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let active = true;
    async function loadFormats() {
      try {
        const [savedFormats, savedTitles, savedHidden, savedLocked] = await Promise.all([
          plugin.storage.getSynced<Record<string, CoverFormat>>(COVER_FORMAT_STORAGE_KEY),
          plugin.storage.getSynced<Record<string, string>>(GALLERY_TITLE_STORAGE_KEY),
          plugin.storage.getSynced<Record<string, boolean>>(TITLES_HIDDEN_STORAGE_KEY),
          plugin.storage.getSynced<Record<string, boolean>>(GALLERY_LOCKED_STORAGE_KEY),
        ]);
        if (active && savedFormats && typeof savedFormats === 'object') setFormats(savedFormats);
        const storedTitle = savedTitles && typeof savedTitles === 'object' ? savedTitles[galleryId] : undefined;
        if (active && storedTitle && storedTitle.trim()) setGalleryTitle(storedTitle.trim());
        if (active && savedHidden && typeof savedHidden === 'object') {
          setTitlesHidden(savedHidden[galleryId] === true);
        }
        if (active && savedLocked && typeof savedLocked === 'object') {
          setLocked(savedLocked[galleryId] === true);
        }
      } catch (error) {
        console.error('Kachelformate konnten nicht geladen werden', error);
      }
    }
    void loadFormats();
    return () => { active = false; };
  }, [plugin, galleryId]);
  useEffect(() => {
    if (!openMenuId && !settingsOpen && !lockMenuOpen) return;
    function close() {
      setOpenMenuId(undefined);
      setFormatMenuOpen(false);
      setSettingsOpen(false);
      setLockMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId, settingsOpen, lockMenuOpen]);
  async function updateFormat(id: string, format: CoverFormat) {
    const next = { ...formats, [id]: format };
    setFormats(next);
    setOpenMenuId(undefined);
    setFormatMenuOpen(false);
    try {
      await plugin.storage.setSynced(COVER_FORMAT_STORAGE_KEY, next);
    } catch (error) {
      console.error('Kachelformat konnte nicht gespeichert werden', error);
    }
  }
  async function removeDocument(id: string) {
    setOpenMenuId(undefined);
    setFormatMenuOpen(false);
    setError('');
    try {
      const document = await plugin.rem.findOne(id);
      if (document) await document.remove();
      if (formats[id]) {
        const next = { ...formats };
        delete next[id];
        setFormats(next);
        await plugin.storage.setSynced(COVER_FORMAT_STORAGE_KEY, next);
      }
      setRefresh((value) => value + 1);
    } catch (error) {
      console.error('Dokument konnte nicht gelöscht werden', error);
      setError('Dieses Dokument konnte nicht gelöscht werden.');
    }
  }
  async function saveGalleryTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = galleryTitleDraft.trim();
    if (savingTitle || !nextTitle) return;
    setSavingTitle(true);
    setError('');
    try {
      const savedTitles = await plugin.storage.getSynced<Record<string, string>>(GALLERY_TITLE_STORAGE_KEY);
      const next = { ...(savedTitles && typeof savedTitles === 'object' ? savedTitles : {}), [galleryId]: nextTitle };
      setGalleryTitle(nextTitle);
      setEditingTitle(false);
      await plugin.storage.setSynced(GALLERY_TITLE_STORAGE_KEY, next);
      requestAnimationFrame(() => editButton.current?.focus());
    } catch (error) {
      console.error('Galerietitel konnte nicht gespeichert werden', error);
      setError('Der Galerietitel konnte nicht gespeichert werden.');
    } finally {
      setSavingTitle(false);
    }
  }
  async function toggleTitlesHidden() {
    const nextHidden = !titlesHidden;
    setTitlesHidden(nextHidden);
    setSettingsOpen(false);
    try {
      const saved = await plugin.storage.getSynced<Record<string, boolean>>(TITLES_HIDDEN_STORAGE_KEY);
      const next = { ...(saved && typeof saved === 'object' ? saved : {}), [galleryId]: nextHidden };
      await plugin.storage.setSynced(TITLES_HIDDEN_STORAGE_KEY, next);
    } catch (error) {
      console.error('Anzeige der Dokumententitel konnte nicht gespeichert werden', error);
    }
  }
  async function setGalleryLocked(nextLocked: boolean) {
    setLocked(nextLocked);
    setSettingsOpen(false);
    setLockMenuOpen(false);
    if (nextLocked) {
      setOpenMenuId(undefined);
      setFormatMenuOpen(false);
    }
    try {
      const saved = await plugin.storage.getSynced<Record<string, boolean>>(GALLERY_LOCKED_STORAGE_KEY);
      const next = { ...(saved && typeof saved === 'object' ? saved : {}), [galleryId]: nextLocked };
      await plugin.storage.setSynced(GALLERY_LOCKED_STORAGE_KEY, next);
    } catch (error) {
      console.error('Sperrstatus der Galerie konnte nicht gespeichert werden', error);
    }
  }
  useEffect(() => {
    let active = true;
    async function applySavedOutline() {
      try {
        const shown = await readGalleryOutline(plugin, galleryId);
        if (!active) return;
        await setGalleryOutline(plugin, galleryId, shown);
        if (active) setOutlineShown(shown);
      } catch (error) {
        console.error('Galerieansicht konnte nicht angewendet werden', error);
        if (active) setOutlineShown(true);
      } finally {
        if (active) setChangingOutline(false);
      }
    }
    void applySavedOutline();
    return () => { active = false; };
  }, [plugin, galleryId]);
  const data = useTrackerPlugin(async (reactivePlugin) => {
    try {
      return { entries: await readGallery(reactivePlugin, galleryId), failed: false };
    } catch (error) {
      console.error('Galerie konnte nicht geladen werden', error);
      return { entries: [], failed: true };
    }
  }, [galleryId, refresh]);

  async function toggleOutline() {
    if (changingOutline) return;
    setChangingOutline(true);
    setError('');
    const shown = !outlineShown;
    try {
      await setGalleryOutline(plugin, galleryId, shown);
      setOutlineShown(shown);
    } catch (error) {
      console.error('Dokumentzeilen konnten nicht umgeschaltet werden', error);
      setError('Die Galerieansicht konnte nicht umgeschaltet werden.');
    } finally {
      setChangingOutline(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !title.trim()) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const documentId = await createGalleryDocument(
        plugin, galleryId, title,
        (id) => { pendingDocumentId.current = id; },
        pendingDocumentId.current,
      );
      pendingDocumentId.current = undefined;
      setAdding(false);
      setTitle('');
      setRefresh((value) => value + 1);
      try {
        await openDocument(documentId);
      } catch (error) {
        console.error('Neues Dokument konnte nicht geöffnet werden', error);
        setError('Das Dokument wurde erstellt. Öffne es über seine Kachel.');
      }
    } catch (error) {
      console.error('Dokument konnte nicht erstellt werden', error);
      const detail = error instanceof Error ? error.message : String(error);
      setError(detail ? 'RemNote meldet: ' + detail : 'Das Dokument konnte nicht erstellt werden.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  async function openDocument(id: string) {
    const document = await plugin.rem.findOne(id);
    if (!document) throw new Error('Dokument nicht verfügbar.');
    await document.openRemAsPage();
  }

  async function open(id: string) {
    setError('');
    try {
      await openDocument(id);
    } catch (error) {
      console.error('Dokument konnte nicht geöffnet werden', error);
      setError('Dieses Dokument konnte nicht geöffnet werden.');
      setRefresh((value) => value + 1);
    }
  }

  return (
    <section className="gallery" aria-label="Galerie">
      <header className="gallery-header">
        <h2 className="gallery-heading">{galleryTitle}</h2>
        <div className={
          settingsOpen
            ? 'gallery-actions is-menu-open'
            : lockMenuOpen
              ? 'gallery-actions is-lock-open'
              : 'gallery-actions'
        }>
          {locked && (
            <>
              <button type="button" className="gallery-lock-btn"
                aria-label="Galerie entsperren" title="Galerie ist gesperrt"
                aria-haspopup="menu" aria-expanded={lockMenuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setOpenMenuId(undefined);
                  setFormatMenuOpen(false);
                  setSettingsOpen(false);
                  setLockMenuOpen((value) => !value);
                }}>
                <LockIcon open={true} />
              </button>
              {lockMenuOpen && (
                <div className="gallery-lock-menu" role="menu" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="gallery-menu-item" role="menuitem"
                    onClick={() => void setGalleryLocked(false)}>
                    <span className="gallery-menu-label">
                      <LockIcon open={true} />
                      <span>Galerie entsperren</span>
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
          <button ref={editButton} type="button" className="gallery-settings-btn"
            aria-label="Einstellungen" title="Einstellungen"
            aria-haspopup="menu" aria-expanded={settingsOpen}
            onClick={(event) => {
              event.stopPropagation();
              setOpenMenuId(undefined);
              setFormatMenuOpen(false);
              setLockMenuOpen(false);
              setSettingsOpen((value) => !value);
            }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="8" x2="12" y2="8" />
              <circle cx="15" cy="8" r="2.5" />
              <line x1="17.5" y1="8" x2="20" y2="8" />
              <line x1="4" y1="16" x2="6.5" y2="16" />
              <circle cx="9" cy="16" r="2.5" />
              <line x1="11.5" y1="16" x2="20" y2="16" />
            </svg>
          </button>
          {settingsOpen && (
            <div className="gallery-settings-menu" role="menu" onClick={(event) => event.stopPropagation()}>
              <button type="button" className="gallery-menu-item" role="menuitem" disabled={editingTitle}
                onClick={() => {
                  setSettingsOpen(false);
                  setError('');
                  setAdding(false);
                  setGalleryTitleDraft(galleryTitle);
                  setEditingTitle(true);
                }}>
                <span className="gallery-menu-label">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    <path d="m15 5 4 4" />
                  </svg>
                  <span>Galerietitel bearbeiten</span>
                </span>
              </button>
              <button type="button" className="gallery-menu-item" role="menuitem" disabled={changingOutline}
                aria-expanded={outlineShown}
                onClick={() => {
                  setSettingsOpen(false);
                  void toggleOutline();
                }}>
                <span className="gallery-menu-label">
                  <OutlineIcon shown={outlineShown} />
                  <span>{outlineShown ? 'Dokumentenzeilen ausblenden' : 'Dokumentenzeilen anzeigen'}</span>
                </span>
              </button>
              <button type="button" className="gallery-menu-item" role="menuitem"
                onClick={() => void toggleTitlesHidden()}>
                <span className="gallery-menu-label">
                  <TitleVisibilityIcon hidden={titlesHidden} />
                  <span>{titlesHidden ? 'Dokumententitel einblenden' : 'Dokumententitel ausblenden'}</span>
                </span>
              </button>
              <div className="gallery-menu-divider" />
              <button type="button" className="gallery-menu-item" role="menuitem"
                onClick={() => void setGalleryLocked(!locked)}>
                <span className="gallery-menu-label">
                  <LockIcon open={locked} />
                  <span>{locked ? 'Galerie entsperren' : 'Galerie sperren'}</span>
                </span>
              </button>
            </div>
          )}
          <button ref={addButton} type="button" className="gallery-new-btn" disabled={adding}
            aria-expanded={adding} aria-label="Neues Dokument" title="Neues Dokument"
            onClick={() => { setError(''); setEditingTitle(false); setAdding(true); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </header>
      {editingTitle && (
        <form className="gallery-form" onSubmit={saveGalleryTitle}>
          <input aria-label="Galerietitel" placeholder="Galerietitel" required autoFocus
            disabled={savingTitle} value={galleryTitleDraft}
            onChange={(event) => setGalleryTitleDraft(event.target.value)} />
          <button type="submit" className="gallery-add" disabled={savingTitle || !galleryTitleDraft.trim()}>
            {savingTitle ? 'Wird gespeichert …' : 'Speichern'}
          </button>
          <button type="button" disabled={savingTitle} onClick={() => {
            setEditingTitle(false);
            setError('');
            requestAnimationFrame(() => editButton.current?.focus());
          }}>Abbrechen</button>
        </form>
      )}
      {adding && (
        <form className="gallery-form" onSubmit={create}>
          <input aria-label="Dokumenttitel" placeholder="Dokumenttitel" required autoFocus
            disabled={saving} value={title} onChange={(event) => setTitle(event.target.value)} />
          <button type="submit" className="gallery-add" disabled={saving || !title.trim()}>
            {saving ? 'Wird erstellt …' : 'Erstellen'}
          </button>
          <button type="button" disabled={saving} onClick={() => {
            setAdding(false);
            setTitle('');
            setError('');
            requestAnimationFrame(() => addButton.current?.focus());
          }}>{pendingDocumentId.current ? 'Schließen' : 'Abbrechen'}</button>
        </form>
      )}
      {error && <p className="gallery-error" role="alert">{error}</p>}
      {!data && <p className="gallery-status" role="status">Galerie wird geladen …</p>}
      {data?.failed && (
        <p className="gallery-status" role="status">
          Die Galerie konnte nicht geladen werden.{' '}
          <button type="button" onClick={() => setRefresh((value) => value + 1)}>Neu laden</button>
        </p>
      )}
      {((data && data.entries.length > 0) || (data && !data.failed && !locked)) && (
        <ul className="gallery-grid">
          {data.entries.map((entry) => {
            const format: CoverFormat = formats[entry.id] ?? 'fill';
            const menuOpen = !locked && openMenuId === entry.id;
            return (
              <li key={entry.id} className={menuOpen ? 'gallery-item is-menu-open' : 'gallery-item'}>
                <button type="button" className={titlesHidden ? 'gallery-card is-title-hidden' : 'gallery-card'}
                  aria-label={entry.title} onClick={() => void open(entry.id)}>
                  <span className="gallery-cover" aria-hidden="true">
                    <Cover key={entry.cover?.url} cover={entry.cover} format={format} />
                  </span>
                  {!titlesHidden && <span className="gallery-title">{entry.title}</span>}
                </button>
                {!locked && (
                  <button type="button" className="gallery-card-menu-btn" aria-label="Kachel-Menü"
                    title="Optionen" aria-haspopup="menu" aria-expanded={menuOpen}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSettingsOpen(false);
                      setLockMenuOpen(false);
                      setOpenMenuId(menuOpen ? undefined : entry.id);
                      setFormatMenuOpen(false);
                    }}>
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="12" cy="5" r="2" />
                      <circle cx="12" cy="12" r="2" />
                      <circle cx="12" cy="19" r="2" />
                    </svg>
                  </button>
                )}
                {menuOpen && (
                  <div className="gallery-menu" role="menu" onClick={(event) => event.stopPropagation()}>
                    <button type="button" className="gallery-menu-item" role="menuitem"
                      aria-expanded={formatMenuOpen}
                      onClick={() => setFormatMenuOpen((value) => !value)}>
                      <span>Format</span>
                      <span aria-hidden="true">{formatMenuOpen ? '▾' : '▸'}</span>
                    </button>
                    {formatMenuOpen && (
                      <div className="gallery-menu-sub" role="menu">
                        {COVER_FORMATS.map((option) => (
                          <button key={option} type="button" role="menuitemradio"
                            aria-checked={format === option}
                            className={format === option ? 'gallery-menu-item is-active' : 'gallery-menu-item'}
                            onClick={() => void updateFormat(entry.id, option)}>
                            <span>{option}</span>
                            <span className="gallery-menu-check" aria-hidden="true">
                              {format === option ? '✓' : ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="gallery-menu-divider" />
                    <button type="button" className="gallery-menu-item is-danger" role="menuitem"
                      onClick={() => void removeDocument(entry.id)}>
                      <span>Löschen</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
          {!data.failed && !locked && (
            <li>
              <button type="button" className="gallery-new" disabled={adding}
                aria-expanded={adding}
                onClick={() => { setError(''); setEditingTitle(false); setAdding(true); }}>
                <span className="gallery-plus" aria-hidden="true">+</span> Neues Dokument
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

function GalleryWidget() {
  const plugin = usePlugin();
  const context = useRunAsync(() => plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>(),
    [plugin]);
  return context?.remId ? <Gallery key={context.remId} galleryId={context.remId} /> : null;
}

renderWidget(GalleryWidget);
