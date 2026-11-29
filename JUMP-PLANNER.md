# Sprungplaner

Unter `/sprungplaner`, über den Dashboard-Button in einem separaten Fenster. Start, Ziel und bis zu 18 eigene Cyno-Zwischenstopps; Route kann lokal auf dem Gerät gespeichert und geladen werden.

56 veröffentlichte Sprungantrieb-Schiffe aus ESI: Capitals, Jump Freighters, Titanen, Black Ops und Rorqual. Schiffswerte stehen in `app/lib/jump-ships.json` (Datenstand im UI). Systempositionen und Sicherheitsstatus werden bei jeder Berechnung über ESI geladen.

Berechnung: Reichweite = Basis × (1 + 0,2 × Jump Drive Calibration). Isotopen pro Abschnitt = aufgerundet(Distanz in LY × Basisverbrauch × (1 − 0,1 × Jump Fuel Conservation) × Jump-Freighters-Schiffsbonus). Kein JF-Bonus bei anderen Schiffen. Volumen aus dem ESI-Isotopentyp. Attribute 867, 868, 866, 1549 und 1312.

Manuell festgelegte Route, keine automatische Wegsuche. Ungültige Abschnitte (Reichweite, Highsec-Ziel, ausgeschlossene Regionen, Fuel Bay) werden markiert; deren Summe ist ausdrücklich nur rechnerisch. Module, Implantate, Brücken, Conduits, Cyno-Verfügbarkeit, Zugriffsrechte, Jammer, Capacitor und Jump Fatigue sind nicht eingerechnet.

Geändert: app/page.tsx, app/cockpit.css, public/service-worker.js; neu: app/sprungplaner/page.tsx, app/api/jump-plan/route.ts, app/lib/jump-plan.ts, app/lib/jump-ships.json, tests/jump-plan.test.mjs. Desktop 1.9.0: main.cjs sowie Versionsdateien; isoliertes separates Planerfenster.

Prüfung: `node --test tests/jump-plan.test.mjs`, TypeScript-Prüfung und Produktionsbuild. Echte ESI-Probe: Rhea, Skills V, Jita → Tama: 7,073181606 LY, 17.683 Nitrogen Isotopes, 530,49 m³. Desktop-Tests: 42 erfolgreich. Lokale HTTP-Vorschau erreichbar; integrierte Browserprüfung wegen net::ERR_FAILED nicht möglich.
Systemauswahl: 8.490 ESI-Systeme (Universums-Liste am 2026-11-29 abgeglichen). Start, Ziel und einzelne Zwischenstopps bieten eine gefilterte Vorschlagsliste mit Tastaturbedienung. Vorhandene gespeicherte Routen bleiben lesbar. Neu: SystemInput.tsx und eve-system-names.json.

Automatik: standardmäßig aktiv; nur Start und Ziel. Breitensuche mit räumlichem Index minimiert die Sprungzahl unter Reichweiten-, Fuel-Bay- und Systembeschränkungen. Keine Gates, keine Cyno- oder Sicherheitsgarantie, keine Fuel-Optimierung. Offizielle SDE-Quelle: https://sde.evetech.net/tranquility/ (Release 20261127T110709Z). app/lib/jump-universe.json enthält 8490 Systeme mit Koordinaten; app/lib/auto-jump.ts berechnet die Route. Manuelle Planung und alte gespeicherte Routen bleiben erhalten.

Routenkarte: RouteMap.tsx zeigt Start, Ziel, nummerierte Zwischenstopps und gerichtete Sprunglinien aus den echten Systemkoordinaten. Auswahl per Maus, Touch, Tastatur oder Systemliste; 3 Projektionen und Zoom. Ungültige Abschnitte gestrichelt. jump-map.ts projiziert gleichmäßig; die Berechnung liefert die geordneten Systeme für manuelle und automatische Routen mit. Kein zusätzliches Karten-Tracking oder externer Kartendienst.

DOTLAN: DotlanMap.tsx bindet die originale Universums-SVG direkt von evemaps.dotlan.net ein; path übernimmt sämtliche Routensysteme in Reihenfolge. Keine Kopie oder Änderung von DOTLAN-Assets. Quellenlink, externe Kartenöffnung und eigene Kartenansicht als Alternative. Sandbox blockiert Navigation des Hauptfensters; Referrer wird nicht gesendet. Systemnamen werden als Kartenparameter an DOTLAN übermittelt; Fuel bleibt die EVE-Control-Berechnung.
