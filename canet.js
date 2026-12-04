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
      var pas = function () { zetHoogte(nav, slot); };
      pas();
      window.addEventListener("resize", pas);
    } else {
      document.body.insertBefore(nav, document.body.firstChild);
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
  window.canet = { voor: voor, ingekaderd: ingekaderd, verborgen: verborgen, sleutelVoor: sleutelVoor, abonnement: ABONNEMENT };

  if (typeof document === "undefined") return;
  if (document.body) plaats();
  else document.addEventListener("DOMContentLoaded", plaats);
})();
