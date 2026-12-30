# Longevity Journey OS

Ügyfél- és klinikai felület egy kitalált longevity szolgáltató, az „Aurea Longevity” példáján. Két nézet egy adatmodellen, az ügyfél kilencvennapos programja és az ellátó csapat munkatere. Minden név, mérés és üzenet mintaadat, a felület nem orvosi eszköz.

## Futtatás

Node 18 vagy újabb kell hozzá, más függőség nincs.

```bash
node build.mjs     # összerakja a két felületet a dist/ mappába
node serve.mjs     # http://localhost:4322
```

- `/alkalmazas` az ügyfél alkalmazása
- `/klinika` az ellátó csapat vezérlőpultja

## Felépítés

- `demo.html` a közös forrás, a `MEMBER_*` és `CLINIC_*` jelölők választják szét a két nézetet
- `app.js` az ügyféloldal, `clinic.js` a klinikai oldal logikája
- `demo-runtime.js` elkapja az `/api/longevity/*` hívásokat, és mintaadatból válaszol. Valódi háttérrendszernél ezt a fájlt kell elhagyni, és a hívásokat a saját szervereddel kiszolgálni
- `styles.css` minden stílus, világos és sötét módban
- a bejelentkezés nincs benne. Az `app.js` és a `clinic.js` lejárt munkamenetnél a `/belepes` címre küld, ezt az oldalt a saját szerveredhez kell elkészíteni

## Építsd meg a sajátodat az AI-modelleddel

Töltsd le vagy klónozd a repót, nyisd meg a mappát az AI-fejlesztőeszközödben, és másold be ezt a kérést.

```text
Olvasd el a README.md és az AGENTS.md fájlt, és indítsd el a projektet.
Ebből szeretnék saját változatot. Előbb kérdezz ki, egyszerre egy kérdéssel.
Ezekre térj ki: a szolgáltatás neve, a program szakaszai, a mért értékek, a szerepkörök és az adatkezelés módja.
Utána cseréld le a mintaadatokat az enyémekre, és futtasd le az ellenőrzést.
Ne találj ki ügyfélvéleményt, eredményt vagy számot. Ami hiányzik, azt kérdezd meg.
A végén mutasd meg az oldalt böngészőben, számítógépes és mobilos méretben is.
```

Ezeket a fájlokat érdemes először átírni: `demo-runtime.js`, `demo.html`, `styles.css`.

## Licenc

A kód az MIT licenc szerint szabadon használható és módosítható, lásd a `LICENSE` fájlt. A betűkre és a stock fotókra a saját licencük vonatkozik.
