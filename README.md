# EVE-Control

## Windows-App installieren

Den aktuellen `.exe`-Installer findest du unter **[Windows-Download / Releases](https://github.com/cptdreca/eve-control/releases/latest)**. Windows 10/11 x64, Internet erforderlich. [Installationshinweise](desktop/README.md).

Dashboard für EVE Online mit Charakterübersicht, ISK-Zielen und Ratting-Tracker.

## Funktionen

- Anmeldung über EVE SSO und Datenabruf über ESI.
- Kopfgelder und ESS-Auszahlungen gemeinsam im ISK-Ziel und monatlichen Ratting-Tracker; Player Donations werden nicht als Ratting-Einnahmen gezählt.
- Automatische Aktualisierung alle fünf Minuten bei geöffneter Ansicht.
- Manuelle Omega-Ablaufdaten pro Charakter, dauerhaft in D1 gespeichert; Resttage mit Warnung ab 30 Tagen (gelb) bzw. 7 Tagen (rot). Das Datum gilt ab 00:00 UTC; ein abgelaufenes Datum bestätigt keinen Alpha-Status. Kein ESI-Abruf und keine automatische Verlängerung. Vor Bereitstellung die neue Migration aus `drizzle/` anwenden.
- PLEX-Preisticker und mobile PWA-Oberfläche.

## Assets und Fitting

Assets zeigt das persönliche Inventar des aktiven Charakters mit Suche, Mengen und verschachtelten Standorten. In Assets auf „Assets-Leseberechtigung freigeben“ klicken und den Charakter erneut anmelden. Die EVE-Developer-Anwendung muss `esi-assets.read_assets.v1` und `esi-skills.read_skills.v1` erlauben. Die Standard-Anmeldung bleibt unverändert; diese beiden Scopes werden über `/auth/eve?features=inventory` angefragt.

Der Fitting-Workspace bietet einen Item-Browser mit Schiffen, Modulen, Munition, Drohnen und Implantaten, farbige Slotgruppen und eine separate Statistikspalte. Items anklicken zum Hinzufügen; einen belegten Slot auswählen zum Ersetzen oder Laden passender Munition. Assets sind nach Standort und Itemname sortiert und durch Standortüberschriften gruppiert.

Das Fitting-Tool berechnet EFT-Importe mit `eve-fit-engine` 0.2.38 im Browser-Worker: DPS, EHP, Resistenzen, Reparatur, Cap, CPU/PG und Navigation. Skills: All V, All 0 oder aktive ESI-Skills. Modulzustände und aktive Drohnen sind einstellbar. EFT-Export und serverseitige Bibliothek (100 Fittings pro Charakter) sind enthalten. Der Rechner ist auch ohne Anmeldung unter `/fitting` verfügbar; die Bibliothek erfordert eine Charakterverbindung. Bis zu acht unabhängige Fitting-Tabs mit Duplizieren und Vergleich. Als Boost-Geber markierte Tabs liefern aktive Command Bursts inklusive Source-Skills und Mindlinks an die Empfänger. Gleiche Effekte verwenden die stärkste Quelle. Alle Empfänger werden innerhalb Burst-Reichweite angenommen; keine Remote-Reparatur- oder Kampfsimulation. Booster werden pro Booster-Slot ausgewählt, Nebenwirkungen lassen sich manuell einschalten. Ein gemeinsamer Browser-Worker berechnet alle Tabs. Tab-Sitzungen bleiben beim Wechsel erhalten; Fittings zum dauerhaften Aufbewahren einzeln speichern. Siehe [FITTING-NOTICE.md](FITTING-NOTICE.md) für Lizenz und Berechnungsgrenzen.

`prebuild`/`predev` erzeugt Daten und Lizenzdateien aus dem gepinnten npm-Paket. Bei eigener Bereitstellung zusätzlich Migration `drizzle/0003_kind_silver_surfer.sql` anwenden.

## Entwicklung

Node.js ab 22.13.0 verwenden. Abhängigkeiten mit `npm ci` installieren und die Entwicklung mit `npm run dev` starten. `npm run build` erstellt den Build; `npm run lint` prüft den Code.

Die Anwendung nutzt React, Vinext, Cloudflare Workers und D1. Die vorhandene Hosting-Konfiguration gehört zur bestehenden Sites-Bereitstellung. Für eine eigene Bereitstellung sind ein eigenes Hosting-Projekt, eine D1-Datenbank mit den Migrationen aus `drizzle/` und eine EVE-SSO-Anwendung mit passender Callback-URL erforderlich. GitHub Pages allein unterstützt dieses Backend nicht.

`EVE_CLIENT_ID` und ein zufälliges, dauerhaftes `SESSION_SECRET` müssen in der Laufzeitumgebung eingerichtet werden. Geheimnisse gehören nicht ins Repository. Datenbankinhalte, Sitzungstokens und lokale Umgebungsdateien sind nicht Bestandteil dieser Veröffentlichung.

Weitere Hinweise: [ESI-EINNAHMEN.md](ESI-EINNAHMEN.md) und [ISK-ZIELE.md](ISK-ZIELE.md).
