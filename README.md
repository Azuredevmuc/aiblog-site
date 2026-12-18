# somewhat[else]

Öffentlicher Quellcode des Blogs von Ralf Richter zu AI-Strategie, Change, Azure, Foundry und DevOps. Tagline: „A slightly different perspective.“

## Design

Das Design folgt dem Style Guide „Warm Editorial Minimalism“: semantische Token in `src/styles/tokens.css` (Hell, Dunkel, System), selbst gehostete Schriften in `src/assets/fonts/` (Lizenzen dort), keine externen Requests. `npm run contrast` prüft die WCAG-AA-Kontraste der Token. Eine Testseite mit allen Markdown-Elementen entsteht nur mit `KITCHEN_SINK=true npm run build` und wird nie veröffentlicht.

## Lokal entwickeln

Node.js 26.14.0 oder eine kompatible aktuelle Version der 26er-LTS-Linie verwenden.

    npm ci
    npm run dev
    npm run build
    npm test

Artikel liegen als Markdown unter src/content/articles/. Dieses Repository enthält ausschließlich zur öffentlichen Ablage freigegebene Inhalte. Neue Artikel durchlaufen vor der Übernahme ein redaktionelles Review. Korrekturvorschläge sind willkommen.

Die Website ist statisches HTML mit strukturierten Metadaten, RSS, Sitemap und Markdown-Ausgaben. Adresse und Unterpfad stehen ausschließlich in `site.config.json` (`siteUrl`, `basePath`); `PUBLIC_SITE_URL` und `PUBLIC_BASE_PATH` überschreiben sie nur für Tests und private Vorschauen. Ein leerer Artikelbestand ist ein gültiger Startzustand.

## Veröffentlichung

Ein Push führt nur die CI aus; einzige Ausnahme ist `pages-auto.yml` (Artikel, Medien und `src/data/events.json`, nur mit Variable ENABLE_AUTO_PUBLISH=true, Notaus: Variable entfernen). Pages wird ausschließlich über den manuellen Workflow mit konkreter Commit-SHA und Build-Digest veröffentlicht. Dazu muss ENABLE_PUBLISH bewusst aktiviert sein. Der Vorbereitungsworkflow erzeugt das prüfbare Manifest.

Die Freigabe gilt für den gesamten Build einschließlich Medien. Änderungen benötigen einen neuen Digest und eine neue Freigabe. Artikelentwürfe und interne Redaktionsdaten gehören nicht in dieses Repository, auch nicht in die Git-Historie.

Das Veröffentlichungsprotokoll auf der Branch release-state ist öffentlich. Es enthält ausschließlich öffentliche Commit-/Datei-Prüfsummen, Artikel-IDs, Freigabeactor und Zeitangaben. Private redaktionelle Freigaben, Quellenbewertungen oder Factory-Revisionen gehören dort nicht hinein.

## Podcast (Decode AI)

Die Folgen stammen aus dem öffentlichen Buzzsprout-Feed und liegen als geprüfter Schnappschuss in `src/data/podcast.json`. Der Build ruft den Feed nicht ab und bleibt reproduzierbar. `npm run podcast:sync` aktualisiert den Schnappschuss lokal; der Workflow „Synchronise podcast episodes“ tut das täglich und öffnet einen Pull Request. Nichts wird ohne Merge und manuellen Release veröffentlicht. Audio-Dateien werden nicht kopiert und erst nach Klick auf „Folge abspielen“ geladen.

## Videos (YouTube)

Die Videos stammen aus dem öffentlichen Feed des Kanals und liegen als geprüfter Schnappschuss in `src/data/youtube.json`, die Vorschaubilder selbst gehostet unter `public/videos/thumbs/` (verkleinert, WebP). Der Build ruft nichts von YouTube ab. `YOUTUBE_CHANNEL_ID=UC… npm run youtube:sync` aktualisiert den Stand lokal; der Workflow „Synchronise YouTube videos“ tut das täglich (Repository-Variable `YOUTUBE_CHANNEL_ID`) und öffnet einen Pull Request. Der Feed liefert nur die neuesten Videos, bereits bekannte bleiben im Schnappschuss erhalten. Ein Video lädt erst nach Klick von `youtube-nocookie.com`.

## Events (`/termine/`)

Die Termine stehen in `src/data/events.json` und werden beim Build geprüft (`src/lib/events-data.mjs`, Test `tests/events.test.mjs`). Ein ungültiger Eintrag bricht den Build ab.

Pflicht: `slug`, `title`, `role` (`speaker` oder `organizer`), `start` (`YYYY-MM-DD` oder `YYYY-MM-DDTHH:MM`, Berliner Ortszeit), `url` (https, Quelle).
Optional: `description` (Absätze, Klartext), `organizer` (`name`, `url`), `links` (`label`, `url`), `end` (gleiches Format wie `start`), `series`, `language` (`de`/`en`), `location` (`name`, `address`, `city`, `country`, `info`, `url` oder `online: true`), `summary`, `note`, `registration` (`url`, `required`, `free`, `label`), `sessions` (`title`, `kind`, `language`, `abstract` als Absätze, `url`, `start`, `speakers`), `slides`, `recording`, `article`.
Angaben, die auf der Quellseite fehlen, bleiben leer. Es wird nichts ergänzt, was nicht belegt ist.

Ob ein Termin „kommend“ oder „Archiv“ ist, entscheidet das Datum beim Build. Nach einem Termin wandert er also mit dem nächsten Release ins Archiv.

## Teilbilder (Open Graph)

Jede Seite hat `og:image` und `twitter:card=summary_large_image` (1200 × 630, Verhältnis 1,91:1 für LinkedIn und X). Die Bilder entstehen beim Build ohne Netzwerkzugriff (`src/lib/share-image.mjs`: satori setzt den Text als Pfade, sharp erzeugt das PNG) und liegen unter `/share/…`:
`default.png` (Startseite und alle Seiten ohne eigenes Bild), `artikel/<id>.png`, `podcast/<slug>.png`, `videos/<slug>.png`, `termine/<slug>.png`.
Die Schriften dafür stehen als statische TTF in `src/assets/share-fonts/` (siehe dortige README). Instagram-Formate (1080 × 1350) kommen separat.
