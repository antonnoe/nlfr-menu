// Netwerkbalk (canet.js): per hostname de juiste gemarkeerde link en regel 2.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const bron = readFileSync(new URL("../canet.js", import.meta.url), "utf8");

// Laad het script zonder document: het stelt dan alleen window.canet beschikbaar.
function laad() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(bron, ctx);
  return ctx.window.canet;
}
const canet = laad();

const REGELS = {
  "infofrankrijk.com": "De kennishub sinds 2001",
  "nederlanders.fr": "Waar Nederlandstaligen sinds 2002 ervaringen en verhalen delen",
  "dossierfrankrijk.nl": "Je eigen dossier, altijd up to date",
  "cafeclaude.fr": "Betrouwbare antwoorden met feiten onderbouwd",
  "nedergids.nl": "Het adresboekje, 200+ adressen, filter op jouw postcode",
  "nieuws.infofrankrijk.com": "Frankrijknieuws, dagelijks actueel met politieke duiding",
  "infopoche.fr": "Alle informatie dans ta poche",
  "communitiesabroad.com": "Gekoppeld aan instanties, datacentrum, financiële parameters en diensten",
};

for (const [host, tekst] of Object.entries(REGELS)) {
  for (const h of [host, "www." + host, host.toUpperCase()]) {
    test(`${h}: markeert ${host} en toont zijn regel`, () => {
      const v = canet.voor(h);
      assert.equal(v.hier, host);
      assert.equal(v.regel.tekst, tekst);
    });
  }
}

test("nederlandersfr.ning.com telt als Nederlanders.fr", () => {
  const v = canet.voor("nederlandersfr.ning.com");
  assert.equal(v.hier, "nederlanders.fr");
  assert.equal(v.regel.tekst, REGELS["nederlanders.fr"]);
});

test("onbekende host: geen link gemarkeerd, regel van Infofrankrijk", () => {
  for (const h of ["voorbeeld.nl", "localhost", "", "blog.infofrankrijk.com"]) {
    const v = canet.voor(h);
    assert.equal(v.hier, null, h);
    assert.equal(v.regel.tekst, REGELS["infofrankrijk.com"], h);
  }
});

test("infopoche: alleen 'dans ta poche' is cursief", () => {
  assert.equal(canet.voor("infopoche.fr").regel.cursief, "dans ta poche");
  assert.equal(canet.voor("infofrankrijk.com").regel.cursief, undefined);
});

test("nederlanders.fr/m en /m/...: balk verborgen, elders niet", () => {
  assert.equal(canet.verborgen("www.nederlanders.fr", "/m"), true);
  assert.equal(canet.verborgen("nederlanders.fr", "/m/iets"), true);
  assert.equal(canet.verborgen("nederlanders.fr", "/menu"), false);
  assert.equal(canet.verborgen("nederlanders.fr", "/"), false);
  assert.equal(canet.verborgen("infofrankrijk.com", "/m"), false);
});

test("abonnementsknop wijst naar Infofrankrijk", () => {
  assert.equal(canet.abonnement, "https://infofrankrijk.com/abonnement/");
});

test("alle CSS-regels beginnen met #canet (niets lekt naar de gastsite)", () => {
  const css = bron.match(/var CSS =([\s\S]*?);\n\n/)[1];
  const tekst = [...css.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join("");
  const plat = tekst.replace(/@media[^{]*\{/g, "");
  const selectors = [...plat.matchAll(/(?:^|\})([^{}]+)\{/g)].map((m) => m[1]);
  assert.ok(selectors.length > 10);
  for (const lijst of selectors)
    for (const sel of lijst.split(",")) assert.ok(sel.trim().startsWith("#canet"), sel);
});

test("vercel.json: canet.js met Cache-Control max-age=300", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const h = v.headers.find((x) => x.source === "/canet.js");
  assert.ok(h);
  assert.match(h.headers.find((k) => k.key === "Cache-Control").value, /max-age=300/);
});

test("in een iframe toont de balk niets en verdwijnt het slot", () => {
  const verwijderd = [];
  const slot = { parentNode: { removeChild: (el) => verwijderd.push(el) } };
  const ctx = {
    document: { body: {}, getElementById: (id) => (id === "canet-slot" ? slot : null), head: {}, createElement: () => { throw new Error("mag niets bouwen"); }, addEventListener() {} },
    location: { hostname: "nieuws.infofrankrijk.com", pathname: "/inbed/zijbalk" },
  };
  ctx.window = { top: {}, self: ctx.window };
  ctx.window.self = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(bron, ctx);
  assert.equal(ctx.window.canet.ingekaderd(), true);
  assert.deepEqual(verwijderd, [slot]);
});
