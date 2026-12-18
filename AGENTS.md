# Vorgaben für die öffentliche Website

- Verwende Node26.14.0 oder kompatible 26er-LTS-Versionen. Warnungen beheben oder konkret dokumentieren; keine pauschale Unterdrückung.
- Dieses Repository ist öffentlich. Keine Entwürfe, Zugangsdaten, internen Redaktionsdaten oder privaten Historien einchecken.
- Fachliche Inhalte benötigen vor der öffentlichen Ablage eine konkrete Autorenfreigabe. Statusänderung allein ist keine Freigabe.
- Website-Code und freigegebene Artikel unabhängig von der Redaktion entwickeln.
- Volltext, Autor, Datum und Quellen müssen ohne JavaScript erschließbar sein. Alle Ausgabeformate müssen konsistent bleiben.
- Ein Push veröffentlicht grundsätzlich keine Website. Ausnahme: `pages-auto.yml` veröffentlicht automatisch, wenn ein Push auf main ausschließlich freigegebene Artikel-, Medien- und Termin-Pfade (`src/data/events.json`) ändert und die Variable `ENABLE_AUTO_PUBLISH` auf true steht. Die Autorenfreigabe der genauen Fassung erfolgt vorher im Newsroom. Code-, Workflow- und Konfigurationsänderungen gehen weiter nur über den manuellen SHA-/Digest-gebundenen Ablauf (`pages.yml`).
- Prüfe Build, Tests und Paketwarnungen bei Änderungen.
