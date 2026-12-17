// Texte proprii pentru cardurile zilnice și chestionarul de pornire.
export const QUOTES = {
  'Încredere': [
    'Nu trebuie să te simți gata. Trebuie doar să începi.',
    'Fiecare promisiune ținută față de tine e o cărămidă în încrederea ta.',
    'Vocea care spune „nu poți” n-a văzut încă ziua 66.',
    'Ești omul care face ce a zis. Azi o dovedești din nou.',
    'Compară-te doar cu cel de ieri.',
    'Încrederea nu vine înainte de acțiune. Vine după.',
    'Ai trecut de zile mai grele decât asta.',
  ],
  'Forță': [
    'Disconfortul de azi e forța de mâine.',
    'Mușchii cresc în repetiții. Caracterul la fel.',
    'Corpul tău ascultă de ce faci, nu de ce plănuiești.',
    'Încă o repetare. Încă o pagină. Încă o zi.',
    'Greul nu se face ușor. Tu te faci mai puternic.',
    'Odihna face parte din antrenament, renunțarea nu.',
    'Fii omul care se ridică primul.',
  ],
  'Disciplină': [
    'Motivația pornește motorul. Disciplina îl ține pornit.',
    'Nu negocia cu tine la 6 dimineața.',
    'Fă-o și în ziua în care n-ai chef. Mai ales atunci.',
    'O zi ratată e un accident. Două sunt un obicei nou.',
    'Libertatea vine din reguli pe care ți le-ai ales singur.',
    'Lucrurile mici, făcute zilnic, bat lucrurile mari făcute rar.',
    'Planul e simplu. Respectă-l.',
  ],
  'Înțelepciune': [
    'Nu poți controla ziua, dar poți controla primul tău pas.',
    'Ce repeți devii.',
    'Lentoarea nu e eșec. Oprirea este.',
    'Întreabă-te seara: ce aș face mai bine mâine?',
    'Liniștea e o abilitate. Antreneaz-o.',
    'Nu toate gândurile merită crezute.',
    'Ce amâni azi devine greutatea de mâine.',
  ],
  'Focus': [
    'Un singur lucru. Până la capăt.',
    'Telefonul poate aștepta 25 de minute.',
    'Atenția ta e cea mai scumpă monedă. Cheltuiește-o bine.',
    'Închide filele. Și pe cele din minte.',
    'Adâncimea bate viteza.',
    'Când nu știi ce urmează, fă următorul pas mic.',
    'Ce primește atenția ta, crește.',
  ],
};

export const CATEGORIES = Object.keys(QUOTES);

export const QUESTIONS = [
  { key: 'sleep', q: 'Cum dormi în ultima vreme?', a: [['good', 'Bine, regulat'], ['bad', 'Târziu și neregulat']] },
  { key: 'sport', q: 'Cât te miști?', a: [['some', 'Fac sport des'], ['none', 'Aproape deloc']] },
  { key: 'screen', q: 'Cât timp stai pe telefon?', a: [['low', 'Rezonabil'], ['high', 'Prea mult']] },
  { key: 'mind', q: 'Citești sau meditezi?', a: [['some', 'Da, uneori'], ['none', 'Nu prea']] },
  { key: 'goal', q: 'Ce vrei cel mai mult în 66 de zile?', a: [['discipline', 'Disciplină'], ['focus', 'Concentrare'], ['calm', 'Liniște interioară']] },
];
