# Gym Logger

Een snelle, overzichtelijke workout-logger voor de iPhone. Het is een PWA: je opent hem in Safari en zet hem op je beginscherm.

## Wat kan hij

- **Trainen**: één tabblad met je gegenereerde **Schema** en je eigen **Programma's** (vaste trainingen met oefeningen, sets, reps, rusttijd en supersets).
- **Losse workouts**: start leeg en voeg onderweg oefeningen toe (meerdere tegelijk).
- **Vorige keer**: per set zie je wat je de vorige keer deed, alvast ingevuld.
- **Progressie**: haalde je vorige keer in elke set de bovenkant van je reps, dan staat er 2,5 kg (benen met stang: 5 kg) meer klaar.
- **Afvinken**: tik ✓ en de rusttimer start. Het gewicht schuift door naar de volgende sets. Onder de volgende set staan grote −/+ knoppen.
- **Supersets**: koppel een oefening aan de volgende; de rust start pas na de laatste.
- **Bezet?** Machine of bank bezet: kies via het menu van de oefening een vervanger die hetzelfde traint. Je open sets gaan mee.
- **Weinig tijd?** Kies hoeveel minuten je nog hebt; de app kort de rest van je training slim in (eerst rust, dan sets, dan de laatste oefeningen).
- **Scherm blijft aan** tijdens een workout, en het piepje aan het einde van de rust kun je uitzetten.
- **PR's**: zwaarste gewicht, beste geschatte 1RM en meeste reps, met een gouden banner en een trofee op de set.
- **Warming-up sets**: automatisch berekend vanuit je werkgewicht.
- **Voortgang**: grafieken per oefening (1RM, zwaarste gewicht, volume of reps) met periodes en een tabel. Afgeronde workouts kun je achteraf bewerken.
- **Lichaamsgewicht**: onder Voortgang → Gewicht. Eén meting per dag, met grafiek en het verschil over 30 dagen. De coach gebruikt je nieuwste gewicht.
- **Vergeten af te ronden?** Staat een workout al uren open zonder afgevinkte set, dan opent de app op het startscherm en rondt hij hem af op het moment van je laatste set (geen workout van 20 uur in je geschiedenis).
- **Oefeningenbibliotheek**: 129 oefeningen met een geanimeerd poppetje, uitvoeringstip, aliassen en je eigen notitie.
- **Offline**: alles staat lokaal op je telefoon. Eén keer per week vraagt de app om een backup (bewaar hem in iCloud Drive); export en import staan ook onder ⚙︎, plus een CSV-export voor Numbers, Excel of Google Sheets.

## Op je iPhone zetten

1. Open https://boelederuyter-lang.github.io/gym-logger/ in **Safari**.
2. Tik op Delen → **Zet op beginscherm**.
3. Open hem vanaf je beginscherm. Hij draait dan fullscreen en werkt ook zonder internet.

Elke telefoon heeft zijn eigen data, dus een vriend kan dezelfde link gebruiken.

## Talen

De app is in het Nederlands en het Engels. Hij volgt de taal van je telefoon (Nederlands als die op Nederlands staat, anders Engels); in **Instellingen → Taal** kies je zelf. Alle teksten staan in de code als `tr('Nederlands', 'English')` (zie `src/i18n.ts`); Engelse oefeningnamen en tips staan in `src/library/english.ts`.

## Instellingen

Via het tandwiel op het startscherm. Alles staat in `src/settings.ts` (bewaard in localStorage).

- **Nieuwe oefeningen**: standaard sets, reps en rust voor oefeningen die je zelf toevoegt. "Auto" laat de app per oefening kiezen (`src/library/defaults.ts`). Buikoefeningen houden hun eigen aantal reps; coachschema's hun eigen plan.
- **Tijdens je workout**: rusttimer automatisch starten, piepje, trillen, scherm aan houden.
- **Gewichten**: stanggewicht en kleinste gewichtstap.
- **Weergave**: thema (automatisch/licht/donker, `src/theme.ts`) en taal.

## Coach en trainingsschema

Tabblad **Trainen → Schema**: een korte vragenlijst (doel, ervaring, dagen, tijd, materiaal, prioriteit, blessures, kracht) en de coach maakt je schema. Alles draait op je telefoon met vaste regels: geen AI, geen internet.

- **Indeling** op basis van je dagen: 2 = full body A/B, 3 = full body A/B/C (ervaren: push/pull/legs), 4 = upper/lower, 5 = upper/lower + push/pull/legs, 6 = push/pull/legs ×2.
- **Oefeningen** passen bij je materiaal en niveau en belasten geen geblesseerd gewricht. Bekende basisoefeningen gaan voor.
- **Reps** volgen je doel, **sets en aantal oefeningen** je tijd. Prioriteitsspieren krijgen 1–2 extra sets per week.
- **Startgewicht**: vul je je kracht in, dan rekent de coach met de Epley-formule een startgewicht uit (iets aan de lichte kant). Anders staat er welk gewicht je moet kiezen.
- **Wissel oefening** per plek, **Opnieuw genereren** voor andere keuzes, **Profiel aanpassen** voor andere antwoorden.
- **Progressie-engine**: bij elke training staan gewicht en reps al klaar, met de reden erbij ("Vorige keer 3×10 gehaald, dus +2,5 kg"). Regels: dubbele progressie, een set onder de ondergrens = zelfde gewicht, 2× vastgezeten = 10% lichter, 3× vast na een deload = ander repbereik of alternatief, RPE 10 op set 1 = niet zwaarder, RPE ≤7 op alle sets = extra stap, lichaamsgewicht = meer reps en daarna een zwaardere variant. Na 5 weken op rij (of als 3+ oefeningen achteruitgaan) volgt een herstelweek met minder sets. Wat je zelf invult gaat voor.
- Na het afvinken van een set kun je met één tik aangeven hoe zwaar hij was (RPE 6–10), of overslaan.
- Trillen bij een record en als de rust voorbij is (in de App Store-app; Safari op de iPhone kan niet trillen).
- Elke week begin je opnieuw met afvinken.
- Met de deelknop krijgt een vriend precies hetzelfde schema (zonder jouw kracht of lichaamsgewicht).
- Schema's van het oude formulier (blok van 4 weken) blijven werken tot je je profiel aanpast.
- Code: `src/coach/` (oefeningendatabase, profiel, generator; los te testen) en `src/plan/` (opslag, workouts starten), schermen `src/screens/Onboarding.tsx` en `src/screens/PlanScreen.tsx`.

## Ontwikkelen

```bash
npm install
npm run dev      # lokale dev-server (galerij met alle animaties: /#figuren)
npm test         # unit-tests (PR's, warming-up, grafieken, migratie, schema)
npm run build    # productie-build in dist/
npm run format   # Prettier
```

Stack: Vite, React, TypeScript, Dexie (IndexedDB), vite-plugin-pwa en Vitest.

## Deployen

Bij een push bouwt `.github/workflows/deploy.yml` de app, draait de tests en publiceert hem op GitHub Pages.
