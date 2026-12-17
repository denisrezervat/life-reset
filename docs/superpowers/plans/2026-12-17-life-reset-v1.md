# Life Reset v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA statică, instalabilă pe Android, cu programul de 66 de zile descris în design.

**Architecture:** Fișiere statice fără build. Logica pură (stare, XP, nivel, serie, înghețări, mod greu) în `js/logic.js`, testată cu `node --test`. UI vanilla JS în `js/app.js` care randează din stare și salvează în localStorage. Service worker pentru offline.

**Tech Stack:** HTML, CSS, JS (ES modules), Web Audio, node:test (doar pentru teste).

**Spec:** `docs/superpowers/specs/2026-12-17-life-reset-design.md`

## Global Constraints
- Tot textul UI în română.
- Fără dependențe npm, fără build. Rulează din GitHub Pages sub calea `/life-reset/` (doar căi relative).
- Date doar în localStorage, cheia `lifereset.v1`.
- Fără nume/logo/sunete/culori copiate din aplicația originală; titlul aplicației: „Life Reset”.
- XP: ușor 10, mediu 20, greu 30. Nivelul n cere 100·n XP (nivel 1→2: 100, 2→3: 200...).
- Înghețare: +1 la fiecare 7 zile de serie; consumată automat pentru o zi ratată.
- Mod greu: zi ratată fără înghețare → −50 XP (nu sub 0) și serie 0.

## Review Focus
- Aplicația închisă câteva zile → la redeschidere, zilele ratate se procesează toate, o singură dată fiecare (test în Task 1).
- Debifarea unei sarcini scade XP-ul înapoi; XP-ul nu devine negativ (Task 1).
- Editarea/ștergerea sarcinilor nu șterge istoricul zilelor trecute (Task 1).
- Import JSON invalid → mesaj de eroare, starea rămâne neschimbată (Task 1).
- Ziua 67+ → programul rămâne utilizabil și oferă prelungire (Task 1).

---

### Task 1: Logica de bază

**Files:** Create `js/logic.js`, `tests/logic.test.mjs`

**Interfaces – Produces:**
- `newState(today: 'YYYY-MM-DD', tasks: Task[]) -> State` — `State = {startDate, programLength:66, tasks:[{id,title,difficulty:'easy'|'medium'|'hard'}], days:{[date]:{done:string[], journal?:string}}, xp, bestStreak, streak, freezes, lastProcessed, settings:{hardMode:false, sound:true}}`
- `dayIndex(state, date) -> number` (1-based)
- `toggleTask(state, date, taskId) -> State` (adaugă/scade XP-ul sarcinii)
- `isDayComplete(state, date) -> boolean`
- `processDays(state, today) -> State` — procesează fiecare zi de la `lastProcessed` exclusiv până la `today` exclusiv: completă → streak+1, la fiecare multiplu de 7 freezes+1; incompletă → dacă freezes>0 freezes−1 (seria rămâne), altfel streak=0 și în mod greu xp=max(0,xp−50). Actualizează bestStreak.
- `levelInfo(xp) -> {level, intoLevel, needed}`
- `suggestTasks(answers: {sleep,sport,screen,mind,goal}) -> Task[]`
- `importState(json: string) -> State` (aruncă eroare la format invalid)

- [ ] Teste: `toggleTask` dă 10/20/30 și le scoate la debifare; `levelInfo(0)={level:1,intoLevel:0,needed:100}`, `levelInfo(100).level===2`, `levelInfo(300).level===3`; 7 zile complete → streak 7, freezes 1; o zi ratată cu înghețare → streak păstrat, freezes 0; ratată fără înghețare în mod greu cu xp 30 → xp 0, streak 0; `processDays` apelat de două ori cu aceeași zi nu schimbă nimic; ștergerea unei sarcini păstrează `days`; `dayIndex` la ziua 67 = 67; `importState('{')` aruncă.
- [ ] Rulează `node --test tests/` → FAIL, implementează, → PASS.
- [ ] Commit.

### Task 2: Interfața și stocarea

**Files:** Create `index.html`, `css/style.css`, `js/app.js`, `js/content.js`

**Interfaces – Consumes:** tot din Task 1. **Produces:** `content.js` exportă `QUOTES: {[categorie]: string[]}` (5 categorii × ≥7 texte proprii) și `QUESTIONS` pentru chestionar.

Ecrane (bară de navigare jos): **Azi** (Ziua X/66, inel de progres, card motivațional, lista sarcinilor cu culori pe dificultate, butoane sus/jos pentru reordonare), **Jurnal**, **Unelte**, **Progres** (nivel, bară XP, serie curentă/maximă, înghețări, grilă 66 zile), **Setări** (mod greu, sunete, editare sarcini, export/import JSON, resetare cu confirmare). Prima pornire → chestionar → sarcini sugerate editabile. Ziua 66 trecută → banner „Prelungește cu 66 de zile”. Navigare înapoi la zile trecute (săgeți lângă „Ziua X”). Temă închisă, iconiță proprie (soare răsărind, SVG).

- [ ] Verificare manuală în Chromium headless (captură de ecran la 390×844) pentru fiecare ecran.
- [ ] Commit.

### Task 3: Sunete, unelte, sărbătorire

**Files:** Create `js/sounds.js`, `js/tools.js`; Modify `js/app.js`

**Produces:** `play(name: 'check'|'uncheck'|'level'|'complete'|'tick')` sintetizat cu Web Audio, respectă `settings.sound`.
- Focus: 25 min lucru / 5 pauză, start/pauză/reset, sunet la final.
- Respirație: cerc animat 4-4-4-4 (inspiră/ține/expiră/ține), durată 1/3/5 min.
- Zi completă → confetti CSS + `complete`; nivel nou → `level` + mesaj.
- [ ] Verificare manuală (captură), commit.

### Task 4: PWA și publicare

**Files:** Create `manifest.webmanifest`, `sw.js`, `icons/icon.svg`, `icons/icon-192.png`, `icons/icon-512.png`, `README.md`

- [ ] Manifest (`display: standalone`, `start_url: "./"`), service worker cache-first pentru fișierele aplicației.
- [ ] Repo public + GitHub Pages din `main` /root; verifică URL-ul răspunde 200.
- [ ] Commit.
