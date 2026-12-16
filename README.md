# AI in Wirkung

Öffentlicher Quellcode des Fachblogs von Ralf Richter zu AI-Strategie, Change, Azure, Foundry und DevOps.

## Lokal entwickeln

Node.js 26.14.0 oder eine kompatible aktuelle Version der 26er-LTS-Linie verwenden.

    npm ci
    npm run dev
    npm run build
    npm test

Artikel liegen als Markdown unter src/content/articles/. Dieses Repository enthält ausschließlich zur öffentlichen Ablage freigegebene Inhalte. Neue Artikel durchlaufen vor der Übernahme ein redaktionelles Review. Korrekturvorschläge sind willkommen.

Die Website ist statisches HTML mit strukturierten Metadaten, RSS, Sitemap und Markdown-Ausgaben. Ein leerer Artikelbestand ist ein gültiger Startzustand.

## Veröffentlichung

Ein Push führt nur die CI aus; einzige Ausnahme ist `pages-auto.yml` (Artikel und Medien, nur mit Variable ENABLE_AUTO_PUBLISH=true, Notaus: Variable entfernen). Pages wird ausschließlich über den manuellen Workflow mit konkreter Commit-SHA und Build-Digest veröffentlicht. Dazu muss ENABLE_PUBLISH bewusst aktiviert sein. Der Vorbereitungsworkflow erzeugt das prüfbare Manifest.

Die Freigabe gilt für den gesamten Build einschließlich Medien. Änderungen benötigen einen neuen Digest und eine neue Freigabe. Artikelentwürfe und interne Redaktionsdaten gehören nicht in dieses Repository, auch nicht in die Git-Historie.

Das Veröffentlichungsprotokoll auf der Branch release-state ist öffentlich. Es enthält ausschließlich öffentliche Commit-/Datei-Prüfsummen, Artikel-IDs, Freigabeactor und Zeitangaben. Private redaktionelle Freigaben, Quellenbewertungen oder Factory-Revisionen gehören dort nicht hinein.
