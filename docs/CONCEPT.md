# Konzept: Wochenplaner-App

> Stand: 24.12.2026 · Status: MVP und Phase A umgesetzt (siehe README)

## Problem

Man nimmt sich viel vor (Malen, Gym, Cybersecurity, Töpfern, Lesen, Schule …), plant zu viel auf einmal und schafft am Ende zu wenig. Es fehlt ein geregelter Ablauf, der zur echten verfügbaren Zeit passt.

## Kernidee

Die App beantwortet für jedes Vorhaben drei Fragen:

1. **Was möchte ich erreichen?**
2. **Wie oft / wie viel?**
3. **Wie passt das rein?**

Aus den Zielen und den festen Terminen entsteht automatisch ein realistischer Wochenplan. Daraus folgen konkrete Ansagen wie *„Heute noch 15 min Malen“* oder *„Morgen 30 min Cybersecurity“*.

**Kernprinzip: Zeit-Budget statt To-do-Liste.** Die App kennt die wirklich freie Zeit pro Woche. Jedes Ziel verbraucht einen Teil davon. Ist das Budget voll, sagt die App das, *bevor* man sich zu viel vornimmt („Was pausieren wir dafür?“).

## Rahmen

| Thema | Entscheidung |
|---|---|
| Plattform | Mobile, zuerst Android |
| Sprache der App | Englisch |
| Installation | APK direkt aufs Handy (kein Store nötig); Play Store eventuell später |
| Zielgruppe | erst persönlich, später eventuell öffentlich, deshalb **alles anpassbar** |

## Bausteine

### Einträge

| Typ | Beispiele | Verhalten |
|---|---|---|
| **Fixed** (Commitment) | Schule, Job-Schichten, Arzttermin | blockiert Zeit, wird nie verschoben |
| **Duty** (Pflicht) | Für eine Klausur lernen, Abgabe | hat eine Deadline, Vorrang vor Interessen |
| **Interest** (Interesse) | Malen, Gym, Lesen | flexibel, füllt die freie Zeit |
| **Free time** | — | bewusst ungeplant, geschützt |

Kategorien, Farben und Arten von festen Terminen kann man frei anlegen.

### Ziele (Interessen)

- Wochenziel: Anzahl Einheiten × Länge oder Minuten pro Woche
- Mindestlänge einer Einheit (z. B. Gym erst ab 45 min sinnvoll)
- Bevorzugte Tageszeit (Early morning / Morning / Afternoon / Evening / Anytime)
- Bevorzugte Tage; andere Tage nur, wenn es nicht anders geht
- Priorität
- Status: active / paused

### Feste Termine

- **Job mit wechselnden Zeiten:** Schichten werden jede Woche neu eingetragen, mit „Copy last week“ als Abkürzung. Im Wochenrückblick erinnert die App daran.
- **Stundenplan mit Versionen:** Jeder Stundenplan gilt ab einem bestimmten Datum (z. B. neues Halbjahr ab 12. Jan). Dazu kommen Ferien und Ausnahmen, einzelne Stunden können ausfallen.
- **Einmalige Termine:** Arzt, Geburtstag, Events.

### Tagestypen, Wach- und Schlafzeiten

- Tagestypen mit eigener Weckzeit, z. B. **Gym-Tag: Aufstehen 5:00**, **Normaler Tag: 7:00**, optional Wochenende.
- **Am Vorabend eines Gym-Tags geht es um 21:00 ins Bett.** Ab ca. 20:30 plant die App nichts mehr.
- Welcher Tag ein Gym-Tag wird, entscheidet der Planer. Ein Gym-Tag kostet also auch den Abend davor.
- **Konfliktregel:** Endet eine Schicht spät, legt der Planer kein Gym auf den nächsten Morgen, sondern weicht auf einen anderen Wunschtag aus. Geht das nicht, warnt er.
- Hinweis am Vorabend: „Gym tomorrow. Wind down, alarm at 5:00?“ Mit einem Tipp wird der Wecker in der Android-Wecker-App gestellt.

### Freie Zeit

Ein einstellbarer Anteil der freien Zeit bleibt ungeplant (Startwert 30 %). Nicht alles soll zu 100 % geregelt sein.

## Planung

1. Wachzeit minus feste Termine minus Puffer ergibt die freien Slots.
2. Ein Anteil davon bleibt als Free time reserviert.
3. Pflichten mit Deadline kommen zuerst.
4. Interessen werden nach Priorität, Wunschzeit, Wunschtagen und Mindestlänge verteilt, mit einer Tages-Obergrenze.
5. **Die ganze Woche wird im Voraus geplant und täglich nachjustiert**, z. B. nach Verschieben, Überspringen oder neuen Terminen.

### Pflichten mit Deadline (Empfehlung)

- Beim Anlegen wählt man die Art (Exam / Assignment / Project) und eine Einschätzung (Easy / Medium / Hard). Die App schlägt einen Gesamtaufwand vor (Klausur z. B. 3 / 6 / 10 h), den man anpassen kann.
- Verteilung: zur Deadline hin dichter. Abgaben bekommen einen Tag Puffer, am Tag vor einer Klausur gibt es nur eine leichte Wiederholung.
- Nach jeder Lerneinheit fragt die App kurz „On track?“. Bei „Need more time“ kommen Einheiten dazu.
- Passt der Aufwand nicht mehr rein, sagt die App das ehrlich und schlägt vor, ein Interesse zu pausieren.
- Später: Die App lernt, ob man sich regelmäßig verschätzt.

## Tägliche Nutzung

- **Today-Screen** als Startseite: was heute noch ansteht, Fortschritt, nächste Einheit.
- Aktionen pro Einheit:
  - **Done**
  - **Just 5 minutes**: Anfangen ist das Schwerste, 5 min zählen auch.
  - **Move**: später heute, morgen oder in einen vorgeschlagenen freien Slot
  - **Skip**: ohne Schuldgefühle; die Minuten werden auf den Rest der Woche verteilt
  - **Change duration**
- **Erinnerungen:** Übersicht am Morgen und eine Erinnerung vor jeder Einheit, beides einstellbar.

## Wochenrückblick

- Kennzahl: **Wie viel vom Vorgenommenen geschafft** (z. B. 7 von 9 Einheiten = 78 %), dazu der Vergleich zur Vorwoche.
- Fortschritt pro Ziel.
- Vorschläge, z. B. „Cybersecurity didn't happen. 1× 45 min on Saturday instead of 2× in the evening?“ → Apply / Keep.
- Aufforderung, die Schichten der nächsten Woche einzutragen.

## Kalender

| Stufe | Inhalt | Status |
|---|---|---|
| 1 | Stundenplan, Schichten und Termine in der App pflegen | MVP |
| 2 | Handy-Kalender (z. B. Google) lesen und Termine als blockiert behandeln | später |
| 3 | Geplante Einheiten in einen eigenen Kalender „Planner“ zurückschreiben | zurückgestellt |

Zurückgestellt: **Fokus-Saisons**. Stattdessen gibt es vorerst den Status „paused“ pro Ziel.

## Design

- Warmer, heller Hintergrund, weich gerundete Karten (Radius ca. 16–20 px), viel Weißraum
- Pastellfarben pro Kategorie: Salbei (Fitness), Lavendel (Kreativ), Himmelblau (Lernen), Sand (Pflichten), Pfirsich (Job), Stein (feste Termine)
- Freie Zeit erscheint als gestrichelte Karte
- Fortschritt als Ringe und Balken, keine Streak-Bestrafung
- Dark Mode geplant
- Jedes Design-Element wird vor dem Bauen als Bild visualisiert

### Mockups

Die Bilder entstehen aus [`mockups/mockups.html`](mockups/mockups.html) mit `node docs/mockups/render.js`. Das Skript muss im Ordner `docs/mockups` ausgeführt werden und braucht Playwright.

| Today | Session actions | Week |
|---|---|---|
| ![Today](mockups/1-today.png) | ![Actions](mockups/2-session-actions.png) | ![Week](mockups/3-week.png) |

| New goal | Commitments | Weekly review |
|---|---|---|
| ![New goal](mockups/4-new-goal.png) | ![Commitments](mockups/5-commitments.png) | ![Review](mockups/6-weekly-review.png) |

## Technik (Vorschlag)

- **React Native + Expo + TypeScript**: ein Code für Android und später iOS
- **Daten lokal** auf dem Handy (MVP: AsyncStorage; SQLite bei Bedarf später), kein Server, kein Login
- `expo-notifications` für Erinnerungen, später `expo-calendar` für den Kalender
- Android-Wecker über einen Intent (`AlarmClock.ACTION_SET_ALARM`)
- APK über **EAS Build**, Installation per Download-Link
- Entwicklung: Code hier im Repo; zum Testen Node.js auf dem eigenen Rechner (Mac oder PC)

## Fahrplan

1. ✅ **MVP:** Ziele und Pflichten anlegen, feste Termine (Stundenplan, Schichten), automatischer Wochenplan, Today-Screen mit Done / Skip / Move / 5 min. Vorgezogen und schon enthalten: Zeit-Budget-Warnung, Tagestypen mit Weck- und Schlafzeiten, Lernplanung für Pflichten, einfacher Wochenrückblick mit Vorschlägen
2. ✅ **Phase A – vollwertiger Kalender:** Wochenansicht als echter Kalender (eigene Farben und Kürzel, rote Jetzt-Linie, Vergangenes blass mit Rand), Today als Tageskalender, Monatsansicht, Tagesseite für jedes Datum, Termin per Tipp auf eine leere Stelle, ganztägige und mehrtägige Termine, Termine über Mitternacht, Wiederholungen (täglich bis jährlich, „nur dieser“ oder „alle“), Ort und Notizen, minutengenaue Zeitauswahl mit der Android-Uhr, Routinen (Frühstück, Schulweg, Mittag- und Abendessen), „Busy“ für Spontanes, höchstens eine Einheit pro Ziel und Tag plus Ruhetage, „Do it now“
3. **Phase B:** Erinnerungen (Push), Backup und Export, Wecker stellen per Tipp, „On track?“-Abfrage nach Lerneinheiten
4. **Phase C:** Google-Kalender-Sync, Homescreen-Widget (braucht die eigene APK)
5. Eigenes App-Icon, Onboarding, Suche, Dark Mode, automatische Feiertage
6. Eventuell Veröffentlichung im Play Store

## Offene Punkte

- Feinschliff des Designs (Farben, Icons, Dark Mode)
- Genaue Planungsregeln (Tages-Obergrenze, Puffer zwischen Terminen)
- App-Name (Arbeitstitel: „Planner“)
