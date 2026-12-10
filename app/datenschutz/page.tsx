export default function Datenschutz() {
  return <main className="legal-page">
    <a className="legal-back" href="/">← Zurück zur App</a>
    <p className="section-label">WEB-BETA · STAND AUGUST 2026</p>
    <h1>Datenschutz</h1>
    <section>
      <h2>Welche Daten verarbeitet werden</h2>
      <p>Nach deiner ausdrücklichen Anmeldung über EVE Online liest die App ausschließlich Standort, Wallet, Skill Queue, Jump Clones, für dich sichtbare Strukturnamen, Industry Jobs, eigene Verträge und eigene Marktaufträge der ausgewählten Charaktere über ESI. Die angeforderten Zugriffsrechte werden vor der Anmeldung bei EVE angezeigt.</p>
    </section>
    <section>
      <h2>Anmeldung und Speicherung</h2>
      <p>Deine EVE-Anmeldung erfolgt direkt bei EVE Online / Fenris Creations. Passwörter werden von dieser App weder gesehen noch gespeichert. Die für erneute ESI-Abfragen erforderlichen Token werden verschlüsselt in einem sicheren, nur für diese Website zugänglichen Browser-Cookie gespeichert.</p>
    </section>
    <section>
      <h2>Assets und Fitting-Tool</h2><p>Assets und aktive Skills werden nach deiner Freigabe über ESI abgerufen. Assets werden nur während der Anzeige im Arbeitsspeicher gehalten. Fitting-Berechnungen laufen lokal auf deinem Gerät. Gespeicherte Fittings inklusive Modulzuständen werden pro Charakter serverseitig gespeichert und können in der Fitting-Bibliothek gelöscht werden.</p>
      <h2>Löschen deiner Daten</h2>
      <p>Mit „Charakter entfernen“ entfernst du den jeweiligen Charakter aus der Sitzung. Wenn du alle Charaktere entfernst, verbleibt keine aktive EVE-Sitzung in der App. Zugriffsrechte kannst du zusätzlich jederzeit in der Kontoverwaltung von EVE Online widerrufen.</p>
    </section>
    <section>
      <h2>Beta und Feedback</h2>
      <p>Die Feedbackfunktion öffnet die Teilen-Funktion deines Geräts beziehungsweise kopiert deinen Text. Die App speichert den Feedbacktext nicht selbst und fügt keine Charakter- oder Zugangsdaten hinzu.</p>
    </section>
    <p className="legal-disclaimer">EVE-Control ist eine unabhängige, inoffizielle Drittanbieter-Anwendung. Es besteht keine Verbindung zu Fenris Creations; EVE-Control ist nicht von Fenris Creations genehmigt, empfohlen oder unterstützt. <a href="/rechtliche-hinweise">Copyright und Marken</a></p>
  </main>;
}
