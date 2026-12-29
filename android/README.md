# EVE Control Android

Direkt installierbare Android-App für https://app.eve-control.de, ab Android 8 (API 26).
Die App verwendet Android Browser Helper 2.7.4 / Trusted Web Activity mit dem kompatiblen Browser des Geräts. EVE-Login, Cookies und Web-Funktionen laufen im Browser. Es gibt keine eingebettete WebView und keinen JavaScript-Native-Bridge-Zugriff. Internet und ein kompatibler aktueller Browser werden benötigt.

## Bauen

JDK 17 oder 21, Gradle 8.13, Android SDK Platform 36 und Build Tools 36.0.0 installieren. Android Studio kann dieses Verzeichnis direkt öffnen. `local.properties` enthält lokal `sdk.dir=...`.

```
gradle assembleRelease lintRelease
```

Das Ergebnis unter `app/build/outputs/apk/release/app-release-unsigned.apk` muss vor der Installation signiert werden. Der GitHub-Workflow erzeugt nur ein unsigniertes Build-Artefakt.

## Signieren und Updates

Der private Release-Schlüssel wird NICHT im Git-Repository gespeichert. Er liegt mit Passwort und Alias im privaten Backup `EVE-Control-Android-Signierschluessel-PRIVAT.zip`. Für weitere Releases denselben Schlüssel verwenden, `versionCode` erhöhen und anschließend signieren. Die App-ID bleibt `de.evecontrol.android`.

```
zipalign -p -f 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks /privater/pfad/eve-control-android.jks --ks-key-alias eve-control --out EVE-Control-Android.apk aligned.apk
apksigner verify --verbose --print-certs EVE-Control-Android.apk
```

Das öffentliche Zertifikat steht in `certificate-sha256.txt`. Die produktive Domain veröffentlicht denselben Fingerabdruck unter `/.well-known/assetlinks.json`. Bei einem Schlüsselwechsel können bestehende Installationen nicht einfach aktualisiert werden. Das private Backup niemals auf GitHub oder öffentlich teilen.

## Installation und Prüfung

APK auf dem Android-Gerät öffnen, für diese Quelle bei Bedarf „Unbekannte Apps installieren“ erlauben und installieren. Keine bestehenden App-Daten löschen.

Manuelle Geräteprüfung: Start, EVE-Login und Rückkehr, Charakterwechsel, Fitting-Worker, Assets, Zurück-Navigation, externe Links, Neustart und Offline-Verhalten. Es wird keine bereits erfolgte Geräteprüfung behauptet. Ohne erfolgreiche Domain-Verknüpfung oder TWA-Unterstützung kann eine Browserleiste angezeigt werden.

EVE Control ist eine inoffizielle Drittanbieter-Anwendung. Spielinhalte und Marken gehören ihren jeweiligen Rechteinhabern. Android Browser Helper und AndroidX-Komponenten stehen unter ihren jeweiligen Open-Source-Lizenzen.

## Android 1.0.1

Behebt einen Startabsturz: Android Browser Helper 2.7.4 aktiviert/deaktiviert beim Start `ManageDataLauncherActivity`. Diese Komponente und ihre Site-Settings-Metadaten müssen im Manifest vorhanden sein. `verify_manifest.py` prüft das zusammengeführte Release-Manifest als Regressionstest. Mit demselben Schlüssel und höherem versionCode als Update über 1.0.0 installieren.
