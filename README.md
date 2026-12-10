# Galerie für RemNote

Ein RemNote-Plugin, das eine übersichtliche Kachel-Galerieansicht für Unterdokumente direkt unter einem Rem-Block bereitstellt.

## Funktionen

- **Galerie einfügen:** Über den Slash-Befehl `/galery` (oder `/galerie` → *Galerie einfügen*) wird an der aktuellen Position ein neuer Galerieblock erstellt.
- **Eigene Dokumente mit Cover:** Neue Dokumente lassen sich über das `+`-Symbol im Header oder (bei leerer Galerie bzw. eingeblendeten Dokumentzeilen) über die Kachel **+ Neues Dokument** anlegen. Bilder im Property-Feld **Cover** werden automatisch als Kachelvorschau angezeigt.
- **Einstellungen-Menü (Schieberegler-Symbol rechts im Header):** Bündelt die Optionen pro Galerie:
  - **Galerietitel bearbeiten:** Passt die Überschrift der Galerie individuell an.
  - **Dokumentenzeilen anzeigen / ausblenden:** Blendet die zugehörigen Dokumentzeilen im RemNote-Outliner ein oder aus (standardmäßig ausgeblendet).
  - **Dokumententitel ausblenden / einblenden:** Blendet die Titelzeilen der Kacheln aus oder ein, bei gleichbleibender Größe der Bildvorschau und rundum abgerundeten Ecken.
  - **Galerie sperren / entsperren:** Blendet im gesperrten Zustand das 3-Punkte-Menü der Kacheln sowie die `+ Neues Dokument`-Kachel aus und zeigt links neben dem Einstellungen-Symbol ein Schnell-Entsperren-Symbol an.
- **Kachel-Menü (`⋮`):** Beim Hovern über eine Kachel erscheint oben rechts ein Menü mit:
  - **Format:** Bilddarstellung pro Kachel umschaltbar zwischen `fill` (Standard), `contain` und `cover` – ohne das Originalbild zu verändern.
  - **Löschen:** Entfernt das zugehörige Dokument direkt aus der Galerie und aus RemNote.
- **Aufgeräumte Oberfläche:** Die Header-Symbole (Einstellungen und `+`) erscheinen nur beim Hovern über die Galerieansicht. Zum Verschieben per Drag & Drop oder Löschen der gesamten Galerie inkl. ausgeblendeter Dokumente kann das native 6-Punkte-Menü von RemNote am übergeordneten Galerie-Rem verwendet werden.

## Berechtigungen & Datenschutz

- **`All` (`ReadCreateModifyDelete`):** Erforderlich, weil der Slash-Befehl `/galery` in beliebigen Dokumenten genutzt werden kann, das Plugin Galerie-Unterdokumente inkl. Cover-Property liest, erstellt und bearbeitet sowie das Löschen einzelner Galeriedokumente über das Kachel-Menü ermöglicht.
- **Datenspeicherung:** Alle Dokumente, Titel und Cover bleiben reguläre RemNote-Daten. Lediglich benutzerdefinierte Galerietitel und Kachelformate werden lokal/synchronisiert über `plugin.storage` gespeichert. Das Plugin sendet keine Daten an externe Server.

## Build aus dem Quellcode

```bash
npm ci
npm run check-types
npm run build
```

Die gebauten Plugin-Dateien werden in `dist/` erzeugt und können als `PluginZip.zip` (mit `manifest.json` im Root des Archivs) in RemNote hochgeladen werden.
