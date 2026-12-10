# Galerie für RemNote

Ein RemNote-Plugin, das eine übersichtliche Kachel-Galerieansicht für Unterdokumente direkt unter einem Rem-Block bereitstellt.

## Funktionen

- **Galerie einfügen:** Über den Slash-Befehl `/galery` (oder `/galerie` → *Galerie einfügen*) wird an der aktuellen Position ein neuer Galerieblock erstellt.
- **Eigene Dokumente mit Cover:** Neue Dokumente lassen sich über das `+`-Symbol im Header oder (bei leerer Galerie bzw. eingeblendeten Dokumentzeilen) über die Kachel **+ Neues Dokument** anlegen. Bilder im Property-Feld **Cover** werden automatisch als Kachelvorschau angezeigt.
- **Individueller Galerietitel:** Über das Bleistift-Symbol im Header lässt sich die Überschrift jeder Galerie individuell anpassen.
- **Dokumentzeilen ein-/ausblenden:** Über das Augensymbol im Header können die zugehörigen Dokumentzeilen im RemNote-Outliner pro Galerie ein- und ausgeblendet werden (standardmäßig ausgeblendet).
- **Kachel-Menü (`⋮`):** Beim Hovern über eine Kachel erscheint oben rechts ein Menü mit:
  - **Format:** Bilddarstellung pro Kachel umschaltbar zwischen `fill` (Standard), `contain` und `cover` – ohne das Originalbild zu verändern.
  - **Löschen:** Entfernt das zugehörige Dokument direkt aus der Galerie und aus RemNote.
- **Einstellungen-Menü (Schieberegler-Symbol):** Ermöglicht das Aus- und Einblenden der Dokumententitel auf den Kacheln pro Galerie (bei ausgeblendeten Titeln füllt das Cover die gesamte Kachel mit rundum abgerundeten Ecken).
- **6-Punkte-Menü neben der Überschrift (`⋮⋮`):** Ermöglicht das Öffnen der Galerie als Seite, das Verschieben der gesamten Galerie samt ausgeblendeter Unterdokumente (nach oben/unten oder per Suche in ein anderes Dokument/Ordner) sowie das vollständige Löschen der Galerie.
- **Aufgeräumte Oberfläche:** Die Header-Symbole (6-Punkte-Menü, Bearbeiten, Auge, Einstellungen, `+`) erscheinen nur beim Hovern über die Galerieansicht.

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
