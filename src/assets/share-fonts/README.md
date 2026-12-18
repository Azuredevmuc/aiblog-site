Statische Instanzen der selbst gehosteten Schriften (Inter 400/500, Newsreader 500 normal/kursiv, IBM Plex Mono 400), abgeleitet aus den Variablen-Schriften in `../fonts/`. Sie dienen nur dem Rendern der Teilbilder beim Build (satori liest kein WOFF2 und keine variablen Schriften). Lizenz: SIL OFL 1.1, siehe `../fonts/licenses/`. Die Dateien werden nicht an Besucher ausgeliefert.

Neu erzeugen (Python mit fonttools und brotli):

    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    f = TTFont('../fonts/inter-latin-wght-normal.woff2'); f.flavor = None
    instancer.instantiateVariableFont(f, {'wght': 500}).save('inter-500.ttf')
