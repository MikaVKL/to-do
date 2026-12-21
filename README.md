# Planner

Mobiler Wochenplaner: Ziele und Pflichten werden automatisch und realistisch in die Woche eingeplant, rund um Schule, Job und Termine. Ein Teil der freien Zeit bleibt bewusst frei.

Konzept: [docs/CONCEPT.md](docs/CONCEPT.md)

| Today | Week | Session | Goal | Commitments | Review |
|---|---|---|---|---|---|
| ![](docs/screenshots/today.png) | ![](docs/screenshots/week.png) | ![](docs/screenshots/session.png) | ![](docs/screenshots/goal.png) | ![](docs/screenshots/commitments.png) | ![](docs/screenshots/review.png) |

## Stand: MVP

- **Ziele**
  - Interessen (x-mal pro Woche) und Pflichten mit Deadline (Exam / Assignment / Project, Aufwand nach Schwierigkeit)
  - Bevorzugte Tageszeiten und Tage, Priorität, pausieren
  - „Does it fit?“-Check direkt beim Anlegen
- **Feste Termine**
  - Stundenpläne mit Gültigkeitsdatum
  - Ferien und Ausnahmen
  - Job-Schichten pro Woche, mit „Copy last week“
  - Einmalige Termine
- **Automatischer Wochenplan**
  - Hält einen festen Anteil Freizeit frei
  - Tages-Obergrenze für Interessen, Puffer zwischen Terminen
  - **Early days:** Ein Ziel am frühen Morgen (z. B. Gym) bedeutet um 5:00 aufstehen und am Vorabend um 21:00 ins Bett. Nach einer späten Schicht wird kein früher Termin eingeplant.
- **Today:** Done, Just 5 min, Move (mit freien Slots), Skip (wird neu verteilt), Change duration
- **Week:** Wochenübersicht, Fortschritt pro Ziel, Hinweis, was nicht reinpasst
- **Review:** Erledigt-Quote, Vergleich zur Vorwoche, Vorschläge, Erinnerung an die Schichten der nächsten Woche

Alle Daten bleiben lokal auf dem Handy. Es gibt noch keine Erinnerungen per Push und keinen Kalender-Sync, siehe Fahrplan im Konzept.

## Auf dem Handy ausprobieren (Expo Go)

Voraussetzung: [Node.js](https://nodejs.org) (LTS) auf dem Rechner und die App **Expo Go** aus dem Play Store auf dem Android-Handy.

```bash
git clone https://github.com/MikaVKL/to-do.git
```

```bash
cd to-do
```

```bash
npm install
```

```bash
npx expo start
```

Den QR-Code im Terminal mit Expo Go scannen. Handy und Rechner müssen im selben WLAN sein. Klappt das nicht, hilft:

```bash
npx expo start --tunnel
```

## Als eigene App installieren (APK, ohne Store)

Du brauchst einen kostenlosen [Expo-Account](https://expo.dev/signup). Die App wird in der Cloud gebaut.

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build -p android --profile preview
```

Beim ersten Mal fragt das Tool, ob es ein Projekt anlegen und einen Signatur-Schlüssel erzeugen soll: beides mit Ja beantworten. Am Ende bekommst du einen Link zur APK. Öffne ihn auf dem Handy, erlaube einmalig „Apps aus unbekannten Quellen installieren“, und die App liegt mit eigenem Icon auf dem Homescreen.

## Entwicklung

```bash
npm test
```

```bash
npm run typecheck
```

- `src/planner/`: Planungslogik ohne UI (Wochenplan, freie Slots, Statistik) mit Tests
- `src/store/`: App-Zustand, lokal gespeichert
- `src/app/`: Screens (Expo Router)
- `src/components/`, `src/theme/`: UI-Bausteine und Farben
