# Life Reset – design (v1)

## De ce
Aplicație personală pentru Denis: un program de 66 de zile de obiceiuri, cu funcționalitate apropiată de „Life Reset: 66 Day Habit”, dar cu interfață și sunete proprii. Folosită pe Android.

## Abordări
1. **PWA statică (HTML/CSS/JS, fără build), pe GitHub Pages** – aleasă. Instalabilă pe Android, merge offline, zero server, ușor de modificat.
2. Aplicație Android nativă (Kotlin) – mai grea de construit și distribuit (APK, fără Play Store).
3. Framework (React/Vite) – nu aduce nimic necesar în v1, adaugă build.

## Obiective (v1)
- Chestionar de pornire (5 întrebări: somn, sport, ecran, citit/minte, obiectiv principal) → propune 4–6 sarcini zilnice, editabile.
- Program de 66 de zile: ziua curentă, progres „Ziua X/66”, poți naviga prin zile trecute; după ziua 66, oferă prelungire.
- Sarcini zilnice cu dificultate (ușor/mediu/greu, colorate) → XP (10/20/30); reordonare.
- Niveluri din XP (pragul crește: nivel n cere 100·n XP).
- Serie (streak): zi completă = toate sarcinile bifate. 1 „înghețare” câștigată la fiecare 7 zile de serie, folosită automat la o zi ratată.
- Mod greu (opțional): zi ratată fără înghețare → -50 XP și seria la 0 (fără mod greu: doar seria la 0).
- Jurnal zilnic: o intrare text pe zi; salvarea bifează sarcina „Jurnal” dacă există.
- Carduri motivaționale zilnice în 5 categorii: Încredere, Forță, Disciplină, Înțelepciune, Focus (texte scrise de noi, în română).
- Unelte: cronometru Focus (25/5) și Respirație/meditație (ciclu 4-4-4-4 ghidat vizual).
- Statistici: XP total, nivel, serie curentă/maximă, calendar 66 zile colorat.
- Sărbătorire la finalizarea zilei (animație + sunet).
- Sunete sintetizate cu Web Audio (bifare, nivel nou, zi completă), comutabile din setări.
- Setări: mod greu, sunete, editare sarcini, export/import date (JSON), resetare program.

## Non-obiective (v1)
Calorii AI, cărți, blocare ecran, social, widget, Health, antrenamente, notificări.

## Anti-obiective
- Copierea numelui de marcă, logo-ului, imaginilor, culorilor sau sunetelor aplicației originale.
- Pierderea datelor: editarea planului nu șterge istoricul.

## Constrângeri
- Date doar pe dispozitiv (localStorage). Export JSON ca backup.
- Totul în română. Temă închisă, mobil întâi.
- Repo `denisrezervat/life-reset`, publicat pe GitHub Pages (repo public).

## Lăsat constructorului
Paleta exactă, iconița (soare răsărind, desen propriu), structura fișierelor, textele cardurilor.
