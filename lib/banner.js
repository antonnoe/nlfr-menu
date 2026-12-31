// lib/banner.js — de Café Jeudi-banner: standaardwaarden, validatie, datumtekst
// en de opmaak. Eén bestand, drie afnemers:
//
//   1. api/banner.js   — leest en schrijft het KV-record "banner"
//   2. index.html      — het menu toont de banner bovenaan het iframe
//   3. banner-beheer.html — het live voorbeeld naast het formulier
//
// Dat het voorbeeld in de beheerpagina PRECIES toont wat het menu rendert, is
// de reden dat de opmaak hier staat en niet in de twee HTML-bestanden. Wijzig
// je bannerHTML(), dan verandert het voorbeeld mee — er is geen tweede kopie
// die kan gaan afwijken.
//
// Dit is een ES-module die ook in de browser draait: onderaan zet hij zichzelf
// op globalThis.NLFR_BANNER, zodat de twee HTML-bestanden hem met
// <script type="module" src="/lib/banner.js"> kunnen laden en daarna gewoon
// window.NLFR_BANNER.* aanroepen.

import { EXTRA_BIJEENKOMSTEN, VERVALLEN } from "./extra-bijeenkomsten.js";

// --- standaardwaarden -------------------------------------------------------

export const KLEUREN = ["#2f6b3a", "#6b3a8f", "#a97a1f", "#1f6b7a"];

export const ONDERSCHRIFTEN = {
  open: "Iedereen is van harte welkom | Soyez les bienvenus",
  leden: "Alleen voor geregistreerde leden",
};

export const STANDAARD = {
  aan: true,
  // ISO-datum van de donderdag waarvoor "ja" is gezet (zie effectieveStand).
  // Zonder datum of na die datum is de banner effectief uit, wat `aan` ook zegt.
  aanTot: null,
  soort: "cafe",
  titel: "Café Jeudi",
  wekelijks: { weekdag: 4, begin: "18:00", eind: "19:30" },
  overslaan: [],
  // Donderdagen die met "gaat niet door" zijn afgezegd (zie cafeJeudiZetten).
  afgezegd: [],
  datumtekst: null,
  kleur: "#2f6b3a",
  onderschrift: "open",
  knop: { tekst: "ENTREZ", url: "https://meet.google.com/gea-tjsy-gwk" },
  uitleg:
    "Café Jeudi is een wekelijkse, ongedwongen bijeenkomst via Google Meet. " +
    "Al meer dan 5 jaar delen we verhalen en tips over wonen in Frankrijk.",
  boek: { titel: "", auteur: "" },
  afbeelding: null,
};

const SOORTEN = ["cafe", "boek", "vrij"];

const DAGEN = ["", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag", "Zondag"];
const MAANDEN = ["", "januari", "februari", "maart", "april", "mei", "juni",
                 "juli", "augustus", "september", "oktober", "november", "december"];

// --- kleine helpers ---------------------------------------------------------

export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function isTijd(s) {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

function isDatum(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [j, m, d] = s.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const t = new Date(Date.UTC(j, m - 1, d));
  return t.getUTCFullYear() === j && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function minutenUit(hhmm) {
  const [u, m] = String(hhmm).split(":").map(Number);
  return u * 60 + m;
}

// Alleen kalenderrekenen: UTC-middernacht als anker, zodat zomertijd geen dag
// kan verschuiven. De tijdzone doet er hieronder alleen toe bij "welke dag en
// hoe laat is het NU in Parijs" — dat is inParijs().
function plusDagen(iso, n) {
  const [j, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(j, m - 1, d + n));
  const p = (x) => String(x).padStart(2, "0");
  return t.getUTCFullYear() + "-" + p(t.getUTCMonth() + 1) + "-" + p(t.getUTCDate());
}

const WEEKDAG = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

// Datum, tijd en weekdag zoals ze OP DIT MOMENT IN PARIJS zijn. De server draait
// in UTC en de bezoeker kan overal zitten; de bijeenkomst is Frans, dus Parijs
// is de enige klok die telt.
export function inParijs(nu) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    weekday: "short", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const p = {};
  for (const deel of f.formatToParts(nu instanceof Date ? nu : new Date(nu))) p[deel.type] = deel.value;
  return {
    iso: p.year + "-" + p.month + "-" + p.day,
    minuten: Number(p.hour) * 60 + Number(p.minute),
    weekdag: WEEKDAG[p.weekday] || 0,
  };
}

// --- datumlogica ------------------------------------------------------------

// De eerstvolgende bijeenkomst als "JJJJ-MM-DD", of null zonder weekschema.
//
// Op de dag zelf telt hij tot "eind" nog als vandaag — wie om 18:30 kijkt moet
// zien dat het NU is, niet pas volgende week. Na "eind" schuift hij een week op.
// Staat de gevonden datum in `overslaan`, dan telkens een week verder.
export function volgendeDatum(rec, nu) {
  const w = rec && rec.wekelijks;
  if (!w || !w.weekdag || !isTijd(w.eind)) return null;
  const over = (Array.isArray(rec.overslaan) ? rec.overslaan : []).concat(VERVALLEN);
  const hier = inParijs(nu || new Date());

  let delta = (w.weekdag - hier.weekdag + 7) % 7;
  if (delta === 0 && hier.minuten >= minutenUit(w.eind)) delta = 7;

  let datum = plusDagen(hier.iso, delta);
  for (let i = 0; i < 60 && over.indexOf(datum) !== -1; i++) datum = plusDagen(datum, 7);
  return datum;
}

// De regel zoals hij in de banner staat:
//   "Donderdag 10 september van 18:00 tot +/- 19:30"
// Een ingevulde datumtekst wint altijd van de berekende regel — dat is de
// ontsnapping voor een eenmalige afwijking ("Kerstborrel, zaterdag 20 dec").
export function datumRegel(rec, nu) {
  if (!rec) return "";
  if (rec.datumtekst != null && String(rec.datumtekst).trim() !== "") {
    return String(rec.datumtekst).trim();
  }
  return regelVoorDatum(rec, volgendeDatum(rec, nu));
}

// Dezelfde regel voor een GEGEVEN datum (zonder datumtekst-ontsnapping). De
// dagnaam komt uit de datum zelf, zodat regel en kalender niet kunnen
// verschillen. Zonder datum of weekschema: "".
function regelVoorDatum(rec, datum) {
  const w = rec && rec.wekelijks;
  if (!datum || !w || !isTijd(w.begin) || !isTijd(w.eind)) return "";
  const [j, m, d] = datum.split("-").map(Number);
  const dag = new Date(Date.UTC(j, m - 1, d)).getUTCDay() || 7;
  return DAGEN[dag] + " " + d + " " + MAANDEN[m] +
         " van " + w.begin + " tot +/- " + w.eind;
}

// De eerstvolgende datum die "Deze week overslaan" toevoegt — dezelfde datum
// die de banner nu toont, zodat de knop doet wat hij zegt.
export function eerstvolgende(rec, nu) {
  return volgendeDatum(rec, nu);
}

// --- effectieve stand --------------------------------------------------------

// DE ENIGE PLEK die bepaalt of de banner nu getoond wordt. `aan` in het record
// is alleen de wens; zonder een "ja" voor een donderdag die nog niet voorbij is,
// blijft de banner uit. Er draait geen cronjob: de terugval naar "nee" gebeurt
// doordat de datum verstrijkt, bij elke lezing opnieuw bepaald in Parijse tijd.
//
//   effectief aan  =  aan === true
//                     EN aanTot is een geldige datum
//                     EN vandaag (Europe/Paris) ligt niet na aanTot
//                     EN aanTot staat niet in `overslaan`
//
// Op de donderdag zelf blijft de banner de hele dag aan, ook na de eindtijd.
// Staat aanTot achteraf in `overslaan`, dan is die bijeenkomst vervallen en dus
// geldt het "ja" niet meer.
//
// Geeft { aan, datum, aanTot }: `datum` is de donderdag waarvoor het geldt of
// null; `aanTot` is de opgeslagen waarde (ook als die verstreken is).
export function effectieveStand(rec, nu) {
  const b = normaliseer(rec);
  const tot = isDatum(b.aanTot) ? b.aanTot : null;
  const vandaag = inParijs(nu || new Date()).iso;
  const aan = b.aan === true && tot !== null && vandaag <= tot &&
              b.overslaan.indexOf(tot) === -1 && VERVALLEN.indexOf(tot) === -1;
  return { aan, datum: aan ? tot : null, aanTot: tot };
}

// --- extra bijeenkomsten ----------------------------------------------------

// De extra bijeenkomst die nu in beeld hoort: vanaf twee dagen ervoor (00:00
// Parijs) tot de eindtijd, de vroegste als er meer zijn. Ongeldige regels in de
// lijst worden overgeslagen. null als er geen is.
export function actieveExtra(nu, lijst) {
  const hier = inParijs(nu || new Date());
  const ok = (Array.isArray(lijst) ? lijst : EXTRA_BIJEENKOMSTEN).filter((x) =>
    x && isDatum(x.datum) && isTijd(x.begin) && isTijd(x.eind) && x.titel &&
    minutenUit(x.eind) > minutenUit(x.begin));
  const nu_ = ok.filter((x) =>
    hier.iso >= plusDagen(x.datum, -2) &&
    (hier.iso < x.datum || (hier.iso === x.datum && hier.minuten < minutenUit(x.eind))));
  nu_.sort((a, b) => (a.datum + a.begin < b.datum + b.begin ? -1 : 1));
  return nu_[0] || null;
}

// Het record zoals het getoond wordt: staat er een extra bijeenkomst in beeld,
// dan neemt die titel, datumregel en tijden over (alles anders, ook knop en
// Meet-link, blijft van het record). Staat ook de donderdag aan, dan wint wat
// het eerst begint; na de eindtijd van die donderdag komt de extra aan de beurt.
// Alleen voor weergave: er wordt niets opgeslagen. Zonder extra komt rec
// ongewijzigd terug.
export function metExtra(rec, nu, lijst) {
  const moment = nu || new Date();
  const extra = actieveExtra(moment, lijst);
  if (!extra) return rec;
  const b = normaliseer(rec);
  const stand = effectieveStand(b, moment);
  if (stand.aan && stand.datum && b.wekelijks && isTijd(b.wekelijks.begin) && isTijd(b.wekelijks.eind)) {
    const hier = inParijs(moment);
    const voorbij = stand.datum < hier.iso ||
      (stand.datum === hier.iso && hier.minuten >= minutenUit(b.wekelijks.eind));
    if (!voorbij && stand.datum + b.wekelijks.begin <= extra.datum + extra.begin) return rec;
  }
  const [j, m, d] = extra.datum.split("-").map(Number);
  const dag = new Date(Date.UTC(j, m - 1, d)).getUTCDay() || 7;
  return {
    ...b,
    aan: true,
    aanTot: extra.datum,
    overslaan: [],
    soort: "cafe",
    titel: extra.titel,
    wekelijks: { weekdag: dag, begin: extra.begin, eind: extra.eind },
    datumtekst: DAGEN[dag] + " " + d + " " + MAANDEN[m] + " van " + extra.begin + " tot " + extra.eind,
    boek: { titel: "", auteur: "" },
    extra: { datum: extra.datum, titel: extra.titel, begin: extra.begin, eind: extra.eind },
  };
}

// De donderdag waar de schakelaar over gaat en wat ervoor gekozen is:
// "ja" (gaat door), "nee" (afgezegd) of "open" (nog niets gekozen). Los van een
// extra bijeenkomst, die heeft een eigen datum.
export function donderdagStand(rec, nu) {
  const b = normaliseer(rec);
  const datum = volgendeDatum(b, nu);
  if (!datum) return { datum: null, stand: "open" };
  if (b.afgezegd.includes(datum)) return { datum, stand: "nee" };
  return { datum, stand: effectieveStand(b, nu).datum === datum ? "ja" : "open" };
}

// Alle donderdagen waarvan vaststaat dat ze niet doorgaan: de vaste lijst in
// lib/extra-bijeenkomsten.js, `overslaan` en wat met "nee" is afgezegd.
export function vervallenDatums(rec) {
  const b = normaliseer(rec);
  return [...new Set([...VERVALLEN, ...b.overslaan, ...b.afgezegd])].sort();
}

// "Café Jeudi ja/nee" vanuit /review: geeft het nieuwe, gevalideerde record.
// ja:true zet aan en aanTot = eerstvolgende bijeenkomst (vandaag telt mee tot de
// eindtijd, overslaan wordt gerespecteerd); ja:false zet uit en leegt aanTot.
export function cafeJeudiZetten(rec, ja, nu) {
  if (typeof ja !== "boolean") return { ok: false, fout: "Veld 'ja' moet true of false zijn." };
  const b = normaliseer(rec);
  if (ja) {
    const datum = volgendeDatum(b, nu);
    if (!datum) return { ok: false, fout: "Er is geen weekschema, dus geen donderdag om op ja te zetten." };
    b.aan = true;
    b.aanTot = datum;
    b.afgezegd = b.afgezegd.filter((d) => d !== datum);
  } else {
    // Onthoud welke donderdag vervalt: Kalender Frankrijk haalt precies die dag weg.
    const datum = donderdagStand(b, nu).datum;
    if (datum && !b.afgezegd.includes(datum)) b.afgezegd = b.afgezegd.concat(datum);
    b.aan = false;
    b.aanTot = null;
  }
  return valideer(b);
}

export function onderschriftTekst(rec) {
  const o = rec && rec.onderschrift;
  if (o == null || o === "") return "";
  return ONDERSCHRIFTEN[o] || String(o);
}

// --- validatie (POST /api/banner) ------------------------------------------

// Geeft { ok:true, record } of { ok:false, fout }. Onbekende velden vallen weg:
// wat hier uit komt is precies het schema, nooit meer.
export function valideer(ruw) {
  if (!ruw || typeof ruw !== "object" || Array.isArray(ruw)) {
    return { ok: false, fout: "Geen object ontvangen." };
  }
  const uit = {};

  if (typeof ruw.aan !== "boolean") return { ok: false, fout: "Veld 'aan' moet true of false zijn." };
  uit.aan = ruw.aan;

  if (ruw.aanTot == null || ruw.aanTot === "") {
    uit.aanTot = null;
  } else if (isDatum(ruw.aanTot)) {
    uit.aanTot = ruw.aanTot;
  } else {
    return { ok: false, fout: "Veld 'aanTot' moet een datum JJJJ-MM-DD zijn of leeg." };
  }

  const soort = ruw.soort == null ? STANDAARD.soort : String(ruw.soort);
  if (SOORTEN.indexOf(soort) === -1) {
    return { ok: false, fout: "Veld 'soort' moet cafe, boek of vrij zijn." };
  }
  uit.soort = soort;

  uit.titel = String(ruw.titel == null || ruw.titel === "" ? STANDAARD.titel : ruw.titel).slice(0, 120);

  if (ruw.wekelijks == null) {
    uit.wekelijks = null;
  } else {
    const w = ruw.wekelijks;
    if (typeof w !== "object" || Array.isArray(w)) return { ok: false, fout: "Veld 'wekelijks' moet een object of null zijn." };
    const dag = Number(w.weekdag);
    if (!Number.isInteger(dag) || dag < 1 || dag > 7) {
      return { ok: false, fout: "Veld 'wekelijks.weekdag' moet 1 (maandag) tot en met 7 (zondag) zijn." };
    }
    if (!isTijd(w.begin) || !isTijd(w.eind)) {
      return { ok: false, fout: "Veld 'wekelijks.begin' en 'wekelijks.eind' moeten als UU:MM." };
    }
    if (minutenUit(w.eind) <= minutenUit(w.begin)) {
      return { ok: false, fout: "De eindtijd moet na de begintijd liggen." };
    }
    uit.wekelijks = { weekdag: dag, begin: w.begin, eind: w.eind };
  }

  const over = ruw.overslaan == null ? [] : ruw.overslaan;
  if (!Array.isArray(over)) return { ok: false, fout: "Veld 'overslaan' moet een lijst datums zijn." };
  for (const d of over) {
    if (!isDatum(d)) return { ok: false, fout: "Ongeldige datum in 'overslaan': " + String(d) + " (verwacht JJJJ-MM-DD)." };
  }
  uit.overslaan = over.slice(0, 200).sort();

  // Alleen echte datums, de laatste twintig; een onbekende waarde valt stil weg.
  uit.afgezegd = [...new Set((Array.isArray(ruw.afgezegd) ? ruw.afgezegd : []).filter(isDatum))].sort().slice(-20);

  uit.datumtekst = ruw.datumtekst == null || String(ruw.datumtekst).trim() === ""
    ? null : String(ruw.datumtekst).trim().slice(0, 160);

  const kleur = String(ruw.kleur == null || ruw.kleur === "" ? STANDAARD.kleur : ruw.kleur);
  if (!/^#[0-9a-fA-F]{6}$/.test(kleur)) return { ok: false, fout: "Veld 'kleur' moet een hexkleur zijn, bijvoorbeeld #2f6b3a." };
  uit.kleur = kleur.toLowerCase();

  uit.onderschrift = ruw.onderschrift == null ? "" : String(ruw.onderschrift).slice(0, 200);

  const knop = ruw.knop == null ? {} : ruw.knop;
  if (typeof knop !== "object" || Array.isArray(knop)) return { ok: false, fout: "Veld 'knop' moet een object zijn." };
  const knopUrl = String(knop.url == null ? "" : knop.url).trim();
  if (knopUrl && !/^https?:\/\//i.test(knopUrl)) {
    return { ok: false, fout: "De knop-URL moet met http:// of https:// beginnen." };
  }
  uit.knop = {
    tekst: String(knop.tekst == null || knop.tekst === "" ? STANDAARD.knop.tekst : knop.tekst).slice(0, 40),
    url: knopUrl,
  };

  uit.uitleg = String(ruw.uitleg == null ? "" : ruw.uitleg).slice(0, 2000);

  const boek = ruw.boek == null ? {} : ruw.boek;
  if (typeof boek !== "object" || Array.isArray(boek)) return { ok: false, fout: "Veld 'boek' moet een object zijn." };
  uit.boek = {
    titel: String(boek.titel == null ? "" : boek.titel).slice(0, 160),
    auteur: String(boek.auteur == null ? "" : boek.auteur).slice(0, 120),
  };

  const afb = ruw.afbeelding == null || String(ruw.afbeelding).trim() === "" ? null : String(ruw.afbeelding).trim();
  if (afb && !/^https?:\/\//i.test(afb)) {
    return { ok: false, fout: "De afbeeldings-URL moet met http:// of https:// beginnen." };
  }
  uit.afbeelding = afb;

  return { ok: true, record: uit };
}

// Een record uit KV of banner.json aanvullen tot het volledige schema, zodat de
// opmaak nooit op een ontbrekend veld stuit.
export function normaliseer(ruw) {
  const basis = JSON.parse(JSON.stringify(STANDAARD));
  if (!ruw || typeof ruw !== "object") return basis;
  const uit = Object.assign(basis, ruw);
  uit.knop = Object.assign({}, STANDAARD.knop, ruw.knop || {});
  uit.boek = Object.assign({}, STANDAARD.boek, ruw.boek || {});
  if (ruw.wekelijks === null) uit.wekelijks = null;
  if (!Array.isArray(uit.overslaan)) uit.overslaan = [];
  if (!Array.isArray(uit.afgezegd)) uit.afgezegd = [];
  return uit;
}

// --- opmaak (lage banner, 26-11-2026) ---------------------------------------
//
// De banner is een wekelijkse oproep die hooguit twee dagen staat en mag niet
// de belangrijkste knop van de pagina lijken: laag, hooguit 50 hoog. Links de
// titel, rechts de knop, en daartussen gecentreerd de datum met het
// onderschrift eronder.
// Wel met kleur (zachtrood vlak, serif-titel, bordeaux datum), want zonder was
// hij te sober. De knop is klein en vol in de gekozen kleur (--bk), die ook in
// de streep links zit.

// De banner als HTML-string. `nu` is alleen voor de tests en het voorbeeld;
// laat hem weg en hij rekent met de echte klok.
//
// Staat de banner uit, dan komt hier "" uit — de aanroeper hoeft niets te
// weten van de reden, en het menu blijft ongestoord.
//
// Wat getoond wordt volgt effectieveStand(): het menu en iedere andere lezer
// zien dezelfde uitkomst. Alleen het voorbeeld in /banner-beheer geeft
// `{ voorbeeld: true }` mee; dat toont de banner zoals hij eruit ziet als hij
// aan staat, ook zonder "ja" voor een donderdag.
export function bannerHTML(rec, nu, opties) {
  const b = normaliseer(rec);
  const voorbeeld = !!(opties && opties.voorbeeld);
  const stand = effectieveStand(b, nu);
  if (voorbeeld ? !b.aan : !stand.aan) return "";

  const kleur = b.kleur || STANDAARD.kleur;
  // Is er een "ja", dan staat daar de datum van het "ja" in de regel, niet de
  // eerstvolgende: na de eindtijd op de donderdag zelf zou die anders al naar
  // volgende week wijzen, een bijeenkomst waar niemand ja op heeft gezegd.
  const eigen = b.datumtekst != null && String(b.datumtekst).trim() !== "";
  const regel = voorbeeld || eigen ? datumRegel(b, nu) : regelVoorDatum(b, stand.datum);
  const onder = onderschriftTekst(b);
  const heeftUitleg = String(b.uitleg || "").trim() !== "";

  // Zonder datumregel is er niets aan te kondigen; de knop wordt dan de weg
  // naar de uitleg in plaats van naar de bijeenkomst.
  const naarUitleg = !regel && heeftUitleg;
  const knopTekst = naarUitleg ? "Lees meer…" : (b.knop.tekst || STANDAARD.knop.tekst);

  let h = '<div class="bnr" style="border-left-color:' + esc(kleur) + ';--bk:' + esc(kleur) + '">';

  if (heeftUitleg) {
    h += '<button type="button" class="bnr-vraag" id="bnrvraag" aria-expanded="false" ' +
         'aria-controls="bnruitleg" aria-label="Wat is dit?" title="Wat is dit?">?</button>';
  }

  h += '<div class="bnr-tekst">';
  h += '<div class="bnr-kop">';
  if (b.afbeelding) {
    h += '<img class="bnr-afb" src="' + esc(b.afbeelding) + '" alt="" width="24" height="24" loading="lazy">';
  }
  h += '<span class="bnr-titel">' + esc(b.titel) + '</span>';
  h += '</div>';

  let mid = "";
  if (b.soort === "boek" && (b.boek.titel || b.boek.auteur)) {
    mid += '<div class="bnr-boek">' + esc(b.boek.titel) +
           (b.boek.titel && b.boek.auteur ? " — " : "") + esc(b.boek.auteur) + '</div>';
  }
  if (regel) mid += '<div class="bnr-datum">' + esc(regel) + '</div>';
  if (onder) mid += '<div class="bnr-onder">' + esc(onder) + '</div>';
  if (mid) h += '<div class="bnr-mid">' + mid + '</div>';
  h += '</div>';

  if (naarUitleg) {
    h += '<button type="button" class="bnr-knop" id="bnrknop">' +
         esc(knopTekst) + '</button>';
  } else if (b.knop.url) {
    h += '<a class="bnr-knop" href="' + esc(b.knop.url) + '" target="_blank" rel="noopener">' +
         esc(knopTekst) + '</a>';
  }

  h += '</div>';

  if (heeftUitleg) {
    h += '<div class="bnr-uitleg" id="bnruitleg" hidden>' + esc(b.uitleg) + '</div>';
  }
  return h;
}

// De CSS die bij bannerHTML() hoort. Ook gedeeld, zodat het voorbeeld in de
// beheerpagina niet alleen dezelfde HTML maar ook dezelfde opmaak krijgt.
export const BANNER_CSS = `
.bnr { display:flex; align-items:center; gap:12px; --bk:#2f6b3a;
       background:rgba(128,0,0,.05); border:1px solid rgba(128,0,0,.14);
       border-left:4px solid #2f6b3a; border-radius:6px; padding:7px 10px 7px 12px; }
.bnr-vraag { position:relative; flex:none; width:24px; height:24px; border-radius:999px; cursor:pointer;
             background:#800000; color:#fff; border:0;
             font-family:'Poppins', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-weight:700;
             font-size:13px; line-height:1; display:grid; place-items:center; padding:0; }
/* De cirkel is 24px, maar het RAAKVLAK is 44px: een onzichtbare uitbreiding
   rond de knop. Op een telefoon mik je anders mis. */
.bnr-vraag::after { content:""; position:absolute; left:50%; top:50%; width:44px; height:44px;
                    transform:translate(-50%,-50%); border-radius:999px; }
.bnr-vraag:hover { filter:brightness(1.15); }
.bnr-vraag:focus-visible { outline:2px solid #800000; outline-offset:2px; }
.bnr-tekst { flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:0 14px; }
.bnr-mid { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:1px; text-align:center; line-height:1.3; }
.bnr-kop { flex:none; display:flex; align-items:center; gap:8px; }
.bnr-afb { flex:none; width:24px; height:24px; border-radius:5px; object-fit:cover; align-self:center; }
.bnr-titel { font-family:Georgia,'Times New Roman',serif; font-size:21px; line-height:1.15; color:#800000; }
.bnr-boek { font-family:'Mulish', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size:14px; font-style:italic; color:rgba(128,0,0,.8); }
.bnr-datum { font-family:'Mulish', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size:14px; font-weight:700; color:#800000; }
.bnr-onder { font-family:'Mulish', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size:13px; color:rgba(128,0,0,.8); }
.bnr-knop { flex:none; display:inline-flex; align-items:center; justify-content:center; position:relative;
            min-height:34px; padding:0 18px; border-radius:6px; cursor:pointer;
            background:var(--bk); color:#fff; border:0; text-decoration:none; letter-spacing:.02em;
            font-family:'Poppins', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-weight:700; font-size:13px; }
/* Ook hier: de knop is 34px hoog, het raakvlak 44px. */
.bnr-knop::after { content:""; position:absolute; left:0; right:0; top:50%; height:44px; transform:translateY(-50%); }
.bnr-knop:hover { filter:brightness(1.08); }
.bnr-knop:focus-visible { outline:2px solid #800000; outline-offset:2px; }
.bnr-uitleg { margin-top:8px; padding:12px 14px; border:1px solid rgba(128,0,0,.14);
              border-radius:6px; background:#fff; font-family:'Mulish', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
              font-size:13.5px; line-height:1.6; color:#5b524f; }
.bnr-uitleg[hidden] { display:none !important; }
@media (max-width:700px) {
  /* Op een telefoon blijft het één rij: vraagteken, tekst, knop. De
     welkomstregel valt weg om hoogte te sparen. */
  .bnr-onder { display:none; }
  .bnr-tekst { flex-wrap:wrap; }
  .bnr-mid { text-align:left; }
}
`;

// Zodat index.html en banner-beheer.html dit bestand als <script type="module">
// kunnen laden en daarna window.NLFR_BANNER gebruiken.
if (typeof globalThis !== "undefined") {
  globalThis.NLFR_BANNER = {
    KLEUREN, ONDERSCHRIFTEN, STANDAARD, BANNER_CSS,
    esc, inParijs, volgendeDatum, datumRegel, eerstvolgende,
    effectieveStand, actieveExtra, metExtra, EXTRA_BIJEENKOMSTEN, cafeJeudiZetten, onderschriftTekst, valideer, normaliseer, bannerHTML,
  };
}
