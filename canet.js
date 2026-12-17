/*
 * Netwerkbalk Communities Abroad: een bestand voor alle platforms.
 * Geserveerd als https://nlfr-menu.vercel.app/canet.js (Cache-Control max-age=300).
 *
 * Gebruik op een gastsite:
 *   <div id="canet-slot" style="min-height:66px"></div>
 *   <script src="https://nlfr-menu.vercel.app/canet.js" defer></script>
 *
 * Het script zet een eigen stijlblok en <nav id="canet"> in de pagina. Alle CSS
 * heeft het voorvoegsel #canet, zodat niets van de gastsite binnenkomt of lekt.
 * Staat er een element met id canet-slot, dan wordt dat de balk; anders komt de
 * balk als eerste kind van body.
 */
(function () {
  "use strict";

  // Lijst en volgorde van regel 1. 'sleutel' is de genormaliseerde hostnaam.
  var LINKS = [
    { sleutel: "infofrankrijk.com", tekst: "Infofrankrijk", url: "https://infofrankrijk.com/" },
    { sleutel: "nieuws.infofrankrijk.com", tekst: "Nieuws", url: "https://nieuws.infofrankrijk.com/" },
    { sleutel: "nederlanders.fr", tekst: "Nederlanders.fr", url: "https://www.nederlanders.fr/" },
    { sleutel: "infopoche.fr", tekst: "Infopoche", url: "https://infopoche.fr/" },
    { sleutel: "dossierfrankrijk.nl", tekst: "Dossier Frankrijk", url: "https://dossierfrankrijk.nl/" },
    { sleutel: "cafeclaude.fr", tekst: "Caf\u00e9 Claude", url: "https://www.cafeclaude.fr/" },
    { sleutel: "nedergids.nl", tekst: "Nedergids", url: "https://nedergids.nl/" }
  ];
  var CA = { sleutel: "communitiesabroad.com", tekst: "Communities Abroad", url: "https://www.communitiesabroad.com/" };

  // Regel 2 per host. Vaste eigen tekst; alleen 'cursief' wordt als <em> gezet.
  var REGELS = {
    "infofrankrijk.com": { tekst: "De kennishub sinds 2001" },
    "nederlanders.fr": { tekst: "Waar Nederlandstaligen sinds 2002 ervaringen en verhalen delen" },
    "dossierfrankrijk.nl": { tekst: "Je eigen dossier, altijd up to date" },
    "cafeclaude.fr": { tekst: "Betrouwbare antwoorden met feiten onderbouwd" },
    "nedergids.nl": { tekst: "Het adresboekje, 200+ adressen, filter op jouw postcode" },
    "nieuws.infofrankrijk.com": { tekst: "Frankrijknieuws, dagelijks actueel met politieke duiding" },
    "infopoche.fr": { tekst: "Alle informatie dans ta poche", cursief: "dans ta poche" },
    "communitiesabroad.com": { tekst: "Gekoppeld aan instanties, datacentrum, financi\u00eble parameters en diensten" }
  };

  var STANDAARD = "infofrankrijk.com";
  var ABONNEMENT = "https://infofrankrijk.com/abonnement/";

  // Hostnaam normaliseren: kleine letters, zonder www., Ning telt als Nederlanders.fr.
  function sleutelVoor(host) {
    var h = String(host || "").toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
    if (h === "nederlandersfr.ning.com") return "nederlanders.fr";
    return h;
  }

  // Wat hoort bij deze host: welke link gemarkeerd is (of null) en welke regel 2.
  function voor(host) {
    var s = sleutelVoor(host);
    var bekend = Object.prototype.hasOwnProperty.call(REGELS, s);
    return {
      hier: bekend ? s : null,
      regel: REGELS[bekend ? s : STANDAARD]
    };
  }

  // Op nederlanders.fr/m (de mobiele pagina) toont de balk niets.
  function verborgen(host, pad) {
    if (sleutelVoor(host) !== "nederlanders.fr") return false;
    var p = String(pad || "");
    return p === "/m" || p.indexOf("/m/") === 0;
  }

  function ingekaderd() {
    try { return window.top !== window.self; } catch (e) { return true; }
  }

  var CSS =
    "#canet{all:initial;display:block;position:relative;width:100%;box-sizing:border-box;" +
    "font-family:Manrope,Mulish,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
    "font-size:13px;line-height:1.3;color:#fff;text-align:left;-webkit-text-size-adjust:100%}" +
    "#canet *,#canet *::before,#canet *::after{box-sizing:border-box;margin:0;padding:0;" +
    "font-family:inherit;letter-spacing:normal;text-transform:none}" +
    "#canet .canet-r1{display:flex;align-items:center;gap:4px 18px;min-height:34px;padding:0 16px;" +
    "background:#800000;color:#fff;font-size:13px}" +
    "#canet .canet-r1 a{display:inline-block;padding:7px 0;color:#fff;font-size:13px;font-weight:500;" +
    "line-height:20px;text-decoration:none;white-space:nowrap;background:none;border:0;border-radius:0}" +
    "#canet .canet-r1 a:hover{text-decoration:underline;text-underline-offset:4px;color:#fff}" +
    "#canet .canet-r1 a.canet-hier{font-weight:800;text-decoration:underline;" +
    "text-decoration-color:#fff;text-decoration-thickness:2px;text-underline-offset:4px}" +
    "#canet .canet-r1 a.canet-ca{margin-left:auto}" +
    "#canet .canet-r2{display:flex;align-items:center;justify-content:space-between;gap:12px;" +
    "min-height:32px;padding:4px 16px;background:#f7efef;color:#5a0000;font-size:12px;line-height:1.35}" +
    "#canet .canet-regel{flex:1 1 auto;min-width:0;color:#5a0000;font-size:12px}" +
    "#canet .canet-regel em{font-style:italic}" +
    "#canet .canet-knop{flex:none;display:inline-block;padding:3px 12px;border-radius:999px;" +
    "background:#800000;color:#fff;font-size:12px;font-weight:700;line-height:1.4;text-decoration:none;" +
    "white-space:nowrap;border:0}" +
    "#canet .canet-knop:hover{background:#5a0000;color:#fff;text-decoration:none}" +
    "#canet a:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    "#canet .canet-r2 a:focus-visible{outline-color:#800000}" +
    "@media (max-width:700px){" +
    "#canet .canet-r1{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;" +
    "scrollbar-width:none;-ms-overflow-style:none;padding:0 12px;gap:4px 16px}" +
    "#canet .canet-r1::-webkit-scrollbar{display:none;width:0;height:0}" +
    "#canet .canet-r1 a{flex:none}" +
    "#canet .canet-r1 a.canet-hier{order:-1}" +
    "#canet .canet-r1 a.canet-ca{display:none}" +
    "#canet .canet-r2{padding:4px 12px}}";

  function maak(naam, klasse, tekst) {
    var el = document.createElement(naam);
    if (klasse) el.className = klasse;
    if (tekst != null) el.textContent = tekst;
    return el;
  }

  function bouwNav(host) {
    var wat = voor(host);
    var nav = maak("nav");
    nav.id = "canet";
    nav.setAttribute("aria-label", "Netwerk Communities Abroad");

    var r1 = maak("div", "canet-r1");
    LINKS.concat([CA]).forEach(function (l) {
      var a = maak("a", l === CA ? "canet-ca" : "", l.tekst);
      a.href = l.url;
      if (l.sleutel === wat.hier) {
        a.className += (a.className ? " " : "") + "canet-hier";
        a.setAttribute("aria-current", "true");
      }
      r1.appendChild(a);
    });
    nav.appendChild(r1);

    var r2 = maak("div", "canet-r2");
    var regel = maak("span", "canet-regel");
    var r = wat.regel;
    var i = r.cursief ? r.tekst.indexOf(r.cursief) : -1;
    if (i < 0) {
      regel.textContent = r.tekst;
    } else {
      regel.appendChild(document.createTextNode(r.tekst.slice(0, i)));
      regel.appendChild(maak("em", "", r.cursief));
      regel.appendChild(document.createTextNode(r.tekst.slice(i + r.cursief.length)));
    }
    r2.appendChild(regel);
    var knop = maak("a", "canet-knop");
    knop.href = ABONNEMENT;
    knop.appendChild(document.createTextNode("Word abonnee "));
    var pijl = maak("span", "", "\u2192");
    pijl.setAttribute("aria-hidden", "true");
    knop.appendChild(pijl);
    r2.appendChild(knop);
    nav.appendChild(r2);
    return nav;
  }

  // ---- Mededeling verhuizing Nederlanders.fr (alleen www.nederlanders.fr en nederlanders.fr) ----
  // Staat los van de netwerkbalk: elke fout hier wordt opgevangen en laat de balk met rust.
  var MED_HOSTS = ["www.nederlanders.fr", "nederlanders.fr"];
  var MED_VERHUISDAG = "2026-12-19";
  var MED_EINDE = "2026-12-20"; // vanaf deze dag (Parijs) verdwijnt de balk altijd
  var MED_LINK = "https://account.infofrankrijk.com/hulp";
  var MED_V2 = "https://v2.nederlanders.fr/start";

  // Drie korte alinea's met elk een kopje. Op de verhuisdag vervalt "nu al" en "tot zaterdag".
  function mededelingUitleg(nu) {
    var dag = datumParijs(nu) === MED_VERHUISDAG;
    return [
      { kop: dag ? "Zo log je in" : "Inloggen kan nu al",
        tekst: "Vul op de nieuwe site het e-mailadres in waarmee je je ooit aanmeldde, of je naam op Nederlanders.fr. Je krijgt een inloglink per mail." +
          (dag ? "" : " Berichten plaats je tot zaterdag nog gewoon hier.") },
      { kop: "Veiliger zonder wachtwoord",
        tekst: "Er is geen wachtwoord meer dat iemand kan raden of stelen. De link werkt \u00e9\u00e9n keer en komt alleen in jouw mailbox. " +
          "Daarna kun je inloggen met je vingerafdruk, gezicht of schermcode. Die blijven op je eigen apparaat." },
      { kop: "Je gegevens",
        tekst: "Je berichten en je profiel staan voortaan in een database in Frankfurt, in de Europese Unie." }
    ];
  }

  // Datum (jjjj-mm-dd) in Parijs.
  function datumParijs(nu) {
    var d = nu || new Date();
    try {
      var delen = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
      if (/^\d{4}-\d{2}-\d{2}$/.test(delen)) return delen;
    } catch (e) { /* val terug */ }
    return new Date(d.getTime() + 3600000).toISOString().slice(0, 10);
  }

  function mededelingRegel(nu) {
    var begin = datumParijs(nu) === MED_VERHUISDAG ? "Vandaag verhuist" : "Zaterdag 19 december verhuist";
    return begin + " Nederlanders.fr naar een nieuw huis, op hetzelfde adres.";
  }

  // NING herken je aan zijn eigen pagina-onderdelen, niet aan de hostnaam.
  function isNing(doc) {
    try {
      return !!(doc && doc.getElementById("xg_body") && doc.getElementById("xg_head") && doc.getElementById("xg_ad_above_header"));
    } catch (e) { return false; }
  }

  function mededelingActief(host, doc, nu) {
    var h = String(host || "").toLowerCase().replace(/\.$/, "");
    if (MED_HOSTS.indexOf(h) < 0) return false;
    if (datumParijs(nu) >= MED_EINDE) return false;
    return isNing(doc);
  }

  var MED_CSS =
    "#canet-med{all:initial;display:block;position:relative;width:100%;box-sizing:border-box;" +
    "font-family:Manrope,Mulish,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
    "font-size:17px;line-height:1.45;color:#2b2623;text-align:left;background:#fff;" +
    "border-bottom:2px solid #800000;box-shadow:0 0 0 100vmax #fff;clip-path:inset(0 -100vmax)}" +
    "#canet-med *,#canet-med *::before,#canet-med *::after{box-sizing:border-box;margin:0;padding:0;font-family:inherit;" +
    "letter-spacing:normal;text-transform:none}" +
    "#canet-med .med-rij{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:8px 12px}" +
    "#canet-med .med-tekst{flex:1 1 280px;min-width:0;font-size:17px;font-weight:600;color:#2b2623;overflow-wrap:anywhere}" +
    "#canet-med .med-kijk{flex:none;display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:999px;" +
    "font-size:17px;font-weight:700;line-height:1.2;text-decoration:none;border:2px solid #800000;background:#800000;color:#fff}" +
    "#canet-med .med-kijk:hover{background:#5a0000;border-color:#5a0000;color:#fff}" +
    "#canet-med .med-knoppen{flex:0 1 auto;min-width:0;max-width:100%;display:flex;flex-wrap:wrap;gap:8px}" +
    "#canet-med .med-uitleg h3{font-size:17px;font-weight:800;color:#800000;margin:12px 0 2px}" +
    "#canet-med button{flex:none;min-height:48px;padding:0 20px;border-radius:999px;font-size:17px;font-weight:700;" +
    "line-height:1.2;cursor:pointer;border:2px solid #800000;background:#800000;color:#fff}" +
    "#canet-med button:hover{background:#5a0000;border-color:#5a0000}" +
    "#canet-med button.med-open{background:#fff;color:#800000}#canet-med button.med-open:hover{background:#f7efef;color:#5a0000}" +
    "#canet-med button.med-sluit{background:#fff;color:#800000}" +
    "#canet-med button.med-sluit:hover{background:#f7efef;color:#5a0000}" +
    "#canet-med .med-uitleg{padding:4px 12px 12px;border-top:1px solid #e5e0dc;background:#f7efef}" +
    "#canet-med .med-uitleg[hidden]{display:none}" +
    "#canet-med .med-uitleg p{font-size:17px;font-weight:400;color:#2b2623;margin:0 0 4px;overflow-wrap:anywhere}" +
    "#canet-med .med-uitleg a{display:inline-block;padding:12px 0;min-height:48px;font-size:17px;font-weight:600;" +
    "color:#800000;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}" +
    "#canet-med a:hover{color:#5a0000}" +
    "#canet-med button:focus-visible,#canet-med a:focus-visible{outline:3px solid #1a1a1a;outline-offset:2px}" +
    "@media (max-width:700px){#canet-med{width:100vw;max-width:100vw}#canet-med .med-rij{padding:8px 12px}#canet-med .med-uitleg{padding:4px 12px 12px}}";

  function bouwMededeling(nu) {
    var wrap = maak("div");
    wrap.id = "canet-med";
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", "Mededeling verhuizing");
    var rij = maak("div", "med-rij");
    rij.appendChild(maak("span", "med-tekst", mededelingRegel(nu)));
    var knoppen = maak("div", "med-knoppen");
    var kijk = maak("a", "med-kijk", "Neem vast een kijkje");
    kijk.href = MED_V2;
    knoppen.appendChild(kijk);
    var open = maak("button", "med-open", "Zo kom je binnen");
    open.type = "button";
    open.setAttribute("aria-expanded", "false");
    open.setAttribute("aria-controls", "canet-med-uitleg");
    knoppen.appendChild(open);
    rij.appendChild(knoppen);
    wrap.appendChild(rij);

    var uitleg = maak("div", "med-uitleg");
    uitleg.id = "canet-med-uitleg";
    uitleg.hidden = true;
    mededelingUitleg(nu).forEach(function (u) {
      uitleg.appendChild(maak("h3", "", u.kop));
      uitleg.appendChild(maak("p", "", u.tekst));
    });
    var p2 = maak("p");
    p2.style.marginTop = "8px";
    var a = maak("a", "", "Kun je niet meer bij je oude e-mailadres?");
    a.href = MED_LINK;
    p2.appendChild(a);
    uitleg.appendChild(p2);
    var sluit = maak("button", "med-sluit", "Sluiten");
    sluit.type = "button";
    uitleg.appendChild(sluit);
    wrap.appendChild(uitleg);

    function zet(aan) {
      uitleg.hidden = !aan;
      open.setAttribute("aria-expanded", aan ? "true" : "false");
      if (!aan) open.focus();
    }
    open.addEventListener("click", function () { zet(uitleg.hidden); });
    sluit.addEventListener("click", function () { zet(false); });
    wrap.addEventListener("keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && !uitleg.hidden) zet(false);
    });
    return wrap;
  }

  // Plaatst de mededeling direct onder de netwerkbalk. Vangt alles op.
  function plaatsMededeling(nav) {
    try {
      if (document.getElementById("canet-med")) return;
      if (!mededelingActief(location.hostname, document)) return;
      var stijl = document.createElement("style");
      stijl.id = "canet-med-stijl";
      stijl.appendChild(document.createTextNode(MED_CSS));
      (document.head || document.documentElement).appendChild(stijl);
      var med = bouwMededeling();
      nav.parentNode.insertBefore(med, nav.nextSibling);
    } catch (e) { /* de netwerkbalk blijft gewoon werken */ }
  }

  function plaats() {
    if (document.getElementById("canet")) return;
    // Nooit in een iframe (zijbalk, PEIL-blok, embeds): daar hoort geen netwerkbalk.
    if (ingekaderd()) {
      var kader = document.getElementById("canet-slot");
      if (kader && kader.parentNode) kader.parentNode.removeChild(kader);
      return;
    }
    if (verborgen(location.hostname, location.pathname)) {
      var leeg = document.getElementById("canet-slot");
      if (leeg && leeg.parentNode) leeg.parentNode.removeChild(leeg);
      return;
    }
    var stijl = document.createElement("style");
    stijl.id = "canet-stijl";
    stijl.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(stijl);

    var nav = bouwNav(location.hostname);
    var slot = document.getElementById("canet-slot");
    if (slot) {
      // Het slot wordt de balk: het houdt zijn plek (geen verschuiving) en krijgt
      // de echte hoogte, ook op een telefoon waar regel 2 over twee regels loopt.
      slot.removeAttribute("id");
      slot.textContent = "";
      slot.appendChild(nav);
      plaatsMededeling(nav);
      var pas = function () { zetHoogte(nav, slot); };
      pas();
      window.addEventListener("resize", pas);
    } else {
      document.body.insertBefore(nav, document.body.firstChild);
      plaatsMededeling(nav);
      zetHoogte(nav, null);
      window.addEventListener("resize", function () { zetHoogte(nav, null); });
    }
  }

  // Echte hoogte van de balk: voor het slot (geen verschuiving) en als CSS-variabele
  // --canet-h op <html>, voor schermen die de hele hoogte vullen (calc(100dvh - var(--canet-h))).
  function zetHoogte(nav, slot) {
    var h = nav.offsetHeight;
    if (slot) slot.style.minHeight = h + "px";
    document.documentElement.style.setProperty("--canet-h", h + "px");
  }

  // Voor tests en voor wie de regels wil nalezen; geen bijwerkingen.
  window.canet = { voor: voor, ingekaderd: ingekaderd, verborgen: verborgen, sleutelVoor: sleutelVoor, abonnement: ABONNEMENT,
    mededeling: { actief: mededelingActief, regel: mededelingRegel, uitleg: mededelingUitleg, datum: datumParijs } };

  if (typeof document === "undefined") return;
  if (document.body) plaats();
  else document.addEventListener("DOMContentLoaded", plaats);
})();
