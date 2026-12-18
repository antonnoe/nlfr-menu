/*
 * Netwerkbalk Communities Abroad, rustige uitvoering ("Stil", keuze eigenaar 18-12-2026).
 * Los bestand naast canet.js; canet.js blijft zoals het is voor de sites die het gebruiken.
 * De lijst met sites, de slogans en het abonnementsadres zijn gelijk aan canet.js
 * (test/canet-stil.test.mjs bewaakt dat): wijzig ze in beide bestanden.
 *
 * Gebruik op een gastsite. De twee links in het slot staan er al voor het script laadt, op
 * dezelfde plek als in de balk, en blijven staan als het script niet laadt:
 *   <style>
 *     #canet-slot{height:48px;box-sizing:border-box;display:flex;align-items:center;padding:0 16px;background:#fff;
 *       box-shadow:inset 0 -1px rgba(128,0,0,.12);font:500 15px/20px Mulish,system-ui,sans-serif}
 *     #canet-slot>a{padding:14px 0;color:#3d3732;text-decoration:none}
 *     #canet-slot>a:last-child{margin-left:auto;color:#800000;font-weight:800}
 *     @media(min-width:1024px){#canet-slot>a:first-child{margin-left:auto}#canet-slot>a:last-child{margin-left:18px}}
 *   </style>
 *   <div id="canet-slot">
 *     <a href="https://www.communitiesabroad.com/">Communities Abroad</a>
 *     <a href="https://infofrankrijk.com/abonnement/">Word abonnee</a>
 *   </div>
 *   <script src="https://nlfr-menu.vercel.app/canet-stil.js" defer></script>
 *
 * Instellen per site, op het slot of op de script-tag:
 *   data-abonnement="https://..."   adres van Word abonnee (standaard Infofrankrijk)
 *   data-site="nederlanders.fr"     welke site vet staat (standaard de hostnaam)
 *   data-thuis="/"                  adres achter de vette naam, voor een site die (nog) op een ander adres staat dan in de
 *                                   lijst (nieuwe Infofrankrijk op www, 18-12-2026); zonder dit kenmerk verandert er niets
 *
 * Vanaf 1024 px alle sites naast elkaar; smaller "Onze sites" met een uitklaplijst.
 * De balk is altijd 48 px hoog. Alle CSS heeft het voorvoegsel #canet-stil.
 */
(function () {
  "use strict";

  // Lijst en volgorde van de sites. 'sleutel' is de genormaliseerde hostnaam.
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

  // Slogan per host. Niet in de balk: de site zet hem zelf in de voettekst (canetStil.voor(host).regel).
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

  // Het element zelf moet nu gelezen worden: na het laden is currentScript leeg.
  var SCRIPT = typeof document !== "undefined" ? document.currentScript : null;

  // Hostnaam normaliseren: kleine letters, zonder www., Ning telt als Nederlanders.fr.
  function sleutelVoor(host) {
    var h = String(host || "").toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
    if (h === "nederlandersfr.ning.com") return "nederlanders.fr";
    return h;
  }

  // Wat hoort bij deze host: welke site vet staat (of null) en welke slogan.
  function voor(host) {
    var s = sleutelVoor(host);
    var bekend = Object.prototype.hasOwnProperty.call(REGELS, s);
    return { hier: bekend ? s : null, regel: REGELS[bekend ? s : STANDAARD] };
  }

  // Alleen een gewoon webadres (of een pad op de eigen site) telt; al het andere geeft het standaardadres.
  function abonnementVoor(waarde) {
    var w = String(waarde || "").trim();
    return /^(https?:\/\/|\/(?!\/))/i.test(w) ? w : ABONNEMENT;
  }

  // Zelfde regel voor het adres van de site zelf; leeg of ongeldig betekent: het adres uit de lijst.
  function thuisVoor(waarde) {
    var w = String(waarde || "").trim();
    return /^(https?:\/\/|\/(?!\/))/i.test(w) ? w : "";
  }

  function ingekaderd() {
    try { return window.top !== window.self; } catch (e) { return true; }
  }

  var CSS =
    "#canet-stil{all:initial;display:block;position:relative;z-index:36;width:100%;box-sizing:border-box;background:#fff;" +
    "font-family:var(--font-mulish,Mulish),Mulish,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
    "font-size:15px;line-height:20px;font-weight:500;color:#3d3732;text-align:left;-webkit-text-size-adjust:100%}" +
    "#canet-stil *{box-sizing:border-box;margin:0;font-family:inherit;letter-spacing:normal;text-transform:none}" +
    "#canet-stil .cs-balk{display:flex;align-items:center;gap:18px;height:48px;padding:0 16px;background:#fff;" +
    "box-shadow:inset 0 -1px rgba(128,0,0,.12)}" +
    "#canet-stil .cs-balk a{flex:none;display:block;padding:14px 4px;margin:0 -4px;color:#3d3732;font-size:15px;line-height:20px;font-weight:500;" +
    "text-decoration:none;white-space:nowrap;background:none;border:0}" +
    "#canet-stil .cs-balk a:hover{text-decoration:underline;text-underline-offset:4px}" +
    "#canet-stil .cs-balk a.cs-hier{color:#231f1c;font-weight:800}" +
    "#canet-stil .cs-balk a.cs-ca{margin-left:auto}" +
    "#canet-stil .cs-balk a.cs-abo{color:#800000;font-weight:800}" +
    "#canet-stil .cs-knop{display:none;align-items:center;gap:6px;height:48px;padding:0 4px;margin:0 -4px;border:0;border-radius:0;background:none;" +
    "color:#3d3732;font-size:15px;line-height:20px;font-weight:500;cursor:pointer;-webkit-appearance:none;appearance:none}" +
    "#canet-stil .cs-knop svg{display:block;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;" +
    "stroke-linecap:round;stroke-linejoin:round}" +
    "#canet-stil .cs-knop[aria-expanded=true] svg{transform:rotate(180deg)}" +
    "#canet-stil .cs-lijst{display:none;list-style:none;padding:0 16px 8px;background:#fff;box-shadow:0 2px 14px rgba(128,0,0,.10)}" +
    "#canet-stil .cs-lijst li{display:block;padding:0;list-style:none}" +
    "#canet-stil .cs-lijst li+li{border-top:1px solid rgba(128,0,0,.12)}" +
    "#canet-stil .cs-lijst a{display:flex;align-items:center;min-height:48px;color:#231f1c;font-size:17px;line-height:1.3;" +
    "font-weight:400;text-decoration:none;background:none}" +
    "#canet-stil .cs-lijst a:hover{color:#800000}" +
    "#canet-stil a:focus-visible,#canet-stil button:focus-visible{outline:2px solid #800000;outline-offset:-2px}" +
    "@media (max-width:1023px){" +
    "#canet-stil .cs-knop{display:flex}" +
    "#canet-stil .cs-balk{justify-content:space-between}" +
    "#canet-stil .cs-balk a.cs-site,#canet-stil .cs-balk a.cs-ca{display:none}" +
    "#canet-stil.cs-open .cs-lijst{display:block}}" +
    "@media (min-width:1024px) and (max-width:1199px){#canet-stil .cs-balk{gap:14px}}" +
    "@media print{#canet-stil{display:none}}";

  function maak(naam, klasse, tekst) {
    var el = document.createElement(naam);
    if (klasse) el.className = klasse;
    if (tekst != null) el.textContent = tekst;
    return el;
  }

  function link(l, klasse) {
    var a = maak("a", klasse, l.tekst);
    a.href = l.url;
    return a;
  }

  function bouwNav(host, abonnement, thuis) {
    var hier = voor(host).hier;
    var nav = maak("nav");
    nav.id = "canet-stil";
    nav.setAttribute("aria-label", "Onze sites");
    var balk = maak("div", "cs-balk");
    var lijst = maak("ul", "cs-lijst");
    lijst.id = "canet-stil-lijst";

    var knop = maak("button", "cs-knop", "Onze sites");
    knop.type = "button";
    knop.setAttribute("aria-expanded", "false");
    knop.setAttribute("aria-controls", lijst.id);
    knop.insertAdjacentHTML("beforeend", '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>');
    balk.appendChild(knop);

    LINKS.forEach(function (l) {
      var a = link(l, "cs-site");
      if (l.sleutel === hier) {
        a.className += " cs-hier";
        if (thuis) a.href = thuis;
        a.setAttribute("aria-current", "true");
      } else {
        // De uitklaplijst noemt de andere sites; waar je bent staat al in de kop eronder.
        var li = maak("li");
        li.appendChild(link(l, ""));
        lijst.appendChild(li);
      }
      balk.appendChild(a);
    });
    var ca = link(CA, "cs-ca" + (CA.sleutel === hier ? " cs-hier" : ""));
    if (CA.sleutel === hier) {
      ca.setAttribute("aria-current", "true");
      if (thuis) ca.href = thuis;
    }
    balk.appendChild(ca);
    balk.appendChild(link({ tekst: "Word abonnee", url: abonnement }, "cs-abo"));
    nav.appendChild(balk);
    nav.appendChild(lijst);

    function zet(open) {
      nav.className = open ? "cs-open" : "";
      knop.setAttribute("aria-expanded", open ? "true" : "false");
    }
    knop.addEventListener("click", function () { zet(knop.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || knop.getAttribute("aria-expanded") !== "true") return;
      zet(false);
      knop.focus();
    });
    return nav;
  }

  function plaats() {
    if (document.getElementById("canet-stil") || document.getElementById("canet")) return;
    var slot = document.getElementById("canet-slot");
    // Nooit in een iframe (zijbalk, PEIL-blok, embeds): daar hoort geen netwerkbalk.
    if (ingekaderd()) {
      if (slot && slot.parentNode) slot.parentNode.removeChild(slot);
      return;
    }
    function kies(naam) {
      return (slot && slot.getAttribute(naam)) || (SCRIPT && SCRIPT.getAttribute(naam)) || "";
    }
    var stijl = maak("style");
    stijl.id = "canet-stil-stijl";
    stijl.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(stijl);

    var nav = bouwNav(kies("data-site") || location.hostname, abonnementVoor(kies("data-abonnement")), thuisVoor(kies("data-thuis")));
    if (slot) {
      // Het slot wordt de balk: dezelfde 48 px, en het groeit alleen mee met de open lijst.
      slot.removeAttribute("id");
      slot.textContent = "";
      slot.style.cssText += ";display:block;height:auto;min-height:48px;padding:0;box-shadow:none";
      slot.appendChild(nav);
    } else {
      document.body.insertBefore(nav, document.body.firstChild);
    }
    // Voor schermen die de hele hoogte vullen: calc(100dvh - var(--canet-h)).
    document.documentElement.style.setProperty("--canet-h", "48px");
  }

  // Voor tests en voor wie de lijst wil nalezen; geen bijwerkingen.
  window.canetStil = { voor: voor, sleutelVoor: sleutelVoor, ingekaderd: ingekaderd, abonnementVoor: abonnementVoor, thuisVoor: thuisVoor, abonnement: ABONNEMENT };

  if (typeof document === "undefined") return;
  if (document.body) plaats();
  else document.addEventListener("DOMContentLoaded", plaats);
})();
