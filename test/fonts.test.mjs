// Geen webfonts meer: de vier pagina's halen Poppins en Mulish niet meer bij
// Google op.
//
// WAAROM. Elke bezoeker betaalde een externe download (en een DNS-lookup en een
// TLS-handshake naar fonts.googleapis.com) voordat er tekst stond. Wie de
// fonts lokaal heeft ziet ze nog steeds; de rest krijgt meteen het systeemfont.
// Dat betekent wel dat de fontstapel ECHT moet doorlopen: staat er alleen
// 'Poppins', sans-serif, dan valt de rest terug op het kale schreefloze font
// van de browser in plaats van op het systeemfont.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const BESTANDEN = ["index.html", "actueel.html", "archief.html", "archief/banner-beheer.html", "lib/banner.js"];
const lees = (naam) => readFileSync(new URL("../" + naam, import.meta.url), "utf8");

// De stapel die overal achter 'Poppins' en 'Mulish' hoort te staan.
const STAPEL = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

for (const naam of BESTANDEN) {
  test(naam + ": geen enkele verwijzing naar Google Fonts", () => {
    const s = lees(naam);
    assert.ok(!/fonts\.googleapis\.com/.test(s), "geen stylesheet van fonts.googleapis.com");
    assert.ok(!/fonts\.gstatic\.com/.test(s), "geen preconnect naar fonts.gstatic.com");
    assert.ok(!/<link[^>]+preconnect/i.test(s), "geen preconnect-regels meer");
  });

  test(naam + ": elke fontstapel loopt door naar het systeemfont", () => {
    const s = lees(naam);
    const stapels = s.match(/font-family\s*:\s*[^;}"']*/g) || [];
    assert.ok(stapels.length > 0, "er staan fontstapels in dit bestand");
    for (const stapel of stapels) {
      if (!/'(Poppins|Mulish)'/.test(stapel)) continue;   // Georgia van de bannertitel e.d.
      assert.ok(stapel.includes("system-ui"), "stapel zonder systeemfont: " + stapel.trim());
      assert.ok(stapel.includes("-apple-system"), "stapel zonder -apple-system: " + stapel.trim());
      assert.ok(/Segoe UI/.test(stapel), "stapel zonder Segoe UI: " + stapel.trim());
      assert.ok(/Roboto/.test(stapel), "stapel zonder Roboto: " + stapel.trim());
      assert.ok(/sans-serif/.test(stapel), "stapel zonder sans-serif: " + stapel.trim());
    }
  });
}

test("de gewichten en groottes zijn niet meegewijzigd", () => {
  // Steekproef op de maten die in de opdracht vastliggen; als iemand bij het
  // omzetten van de fonts ook aan de typografie zit, valt dat hier om.
  const menu = lees("index.html");
  assert.match(menu, /\.sknop \{[^}]*font-weight: 700; font-size: 16px/, "Menu-knop");
  assert.match(menu, /\.deurkop \.dn \{[^}]*font-weight: 700; font-size: 15px/, "deurkop");
  // Groepskop en menulink zijn bewust vergroot voor het 60-plus publiek:
  // 11,5 -> 12,5 en 13,5 -> 15. Zie test/menu-lettergrootte.test.mjs, daar
  // staat wat er in de browser bij is nagemeten.
  assert.match(menu, /\.gk \{[^}]*font-weight: 700; font-size: 12\.5px/, "groepskop");
  assert.match(menu, /\.grp a \{[^}]*font-size: 15px/, "menulinks");

  const banner = lees("lib/banner.js");
  // Sinds 26-11-2026 is de banner één lage regel. De titel houdt zijn serif
  // (besluit Anton: zonder kleur en titelletter was de banner te sober), maar
  // op 21px in plaats van 24px zodat de banner binnen de 50 hoog blijft.
  assert.match(banner, /\.bnr-titel \{ font-family:Georgia[^}]*font-size:21px/, "de bannertitel blijft een serif, op 21px");
});

test("Poppins en Mulish staan nog wel vooraan, voor wie ze lokaal heeft", () => {
  for (const naam of BESTANDEN) {
    const s = lees(naam);
    if (!/font-family/.test(s)) continue;
    assert.match(s, /'Poppins',\s*system-ui/, naam + ": Poppins hoort de eerste keus te blijven");
    assert.match(s, /'Mulish',\s*system-ui/, naam + ": Mulish hoort de eerste keus te blijven");
  }
});

// Uitzondering (herstelronde 1, 26-11-2026): de redactietool /redactie gebruikt de huisstijlletters
// Manrope en Source Serif 4 (zelfde als nieuws.infofrankrijk.com, docs/huisstijl). Dat is een
// bewuste keuze voor alleen dit beheerscherm; het menu (index.html) en Nu actueel (actueel.html)
// blijven zonder webfonts, daarvoor gelden de tests hierboven ongewijzigd.
test("redactie.html: huisstijlletters zelf gehost, met terugval op het systeemfont", () => {
  const s = lees("redactie.html");
  assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(s));
  assert.match(s, /href="\/fonts\/fonts-redactie\.css"/);
  assert.match(s, /body\{[^}]*font-family:Manrope,system-ui/);
  assert.match(s, /\.t\{font-family:"Source Serif 4",Georgia/);
});

test("het menu en Nu actueel blijven zonder Google Fonts, ook nu redactie.html ze wel gebruikt", () => {
  for (const naam of ["index.html", "actueel.html"]) {
    assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(lees(naam)), naam);
  }
});
