// Rustige netwerkbalk (canet-stil.js): zelfde lijst en slogans als canet.js, dat zelf ongewijzigd blijft.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const lees = (naam) => readFileSync(new URL("../" + naam, import.meta.url), "utf8");
const bron = lees("canet-stil.js");

function laad(tekst) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(tekst, ctx);
  return ctx.window;
}
const stil = laad(bron).canetStil;

// De gegevens uit een van beide bestanden, zonder het bestand zelf aan te passen.
function gegevens(naam) {
  const deel = lees(naam).match(/ {2}var LINKS = [\s\S]*?var ABONNEMENT = "[^"]+";/)[0];
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(deel + ";uit = JSON.stringify({LINKS, CA, REGELS, STANDAARD, ABONNEMENT})", ctx);
  return JSON.parse(ctx.uit);
}

test("sites, volgorde, adressen, slogans en abonnementsadres gelijk aan canet.js", () => {
  const oud = gegevens("canet.js");
  assert.equal(oud.LINKS.length, 7);
  assert.deepEqual(gegevens("canet-stil.js"), oud);
});

test("zelfde keuze per host als canet.js", () => {
  const canet = laad(lees("canet.js")).canet;
  for (const h of ["www.nederlanders.fr", "nederlandersfr.ning.com", "INFOFRANKRIJK.com", "nedergids.nl", "communitiesabroad.com", "localhost", ""])
    assert.equal(JSON.stringify(stil.voor(h)), JSON.stringify(canet.voor(h)), h);
});

test("Word abonnee: instelbaar, standaard het adres van canet.js, geen vreemde adressen", () => {
  const standaard = "https://infofrankrijk.com/abonnement/";
  assert.equal(stil.abonnement, standaard);
  for (const w of ["", null, "javascript:alert(1)", "//elders.nl", "data:text/html,x"]) assert.equal(stil.abonnementVoor(w), standaard, String(w));
  assert.equal(stil.abonnementVoor("https://voorbeeld.nl/abo"), "https://voorbeeld.nl/abo");
  assert.equal(stil.abonnementVoor("/abonnement"), "/abonnement");
});

test("alle CSS-regels beginnen met #canet-stil (niets lekt naar de gastsite)", () => {
  const css = bron.match(/var CSS =([\s\S]*?);\n\n/)[1];
  const plat = [...css.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join("").replace(/@media[^{]*\{/g, "");
  const selectors = [...plat.matchAll(/(?:^|\})([^{}]+)\{/g)].map((m) => m[1]);
  assert.ok(selectors.length > 10);
  for (const lijst of selectors) for (const sel of lijst.split(",")) assert.ok(sel.trim().startsWith("#canet-stil"), sel);
});

test("uitklaplijst: aria-expanded, aria-controls, Escape en regels van 48 px", () => {
  for (const r of [/"aria-expanded", "false"/, /"aria-controls", lijst\.id/, /e\.key !== "Escape"/, /\.cs-lijst a\{[^}]*min-height:48px/, /\.cs-balk\{[^}]*height:48px/])
    assert.match(bron, r);
});

test("in een iframe toont de balk niets en verdwijnt het slot", () => {
  const weg = [];
  const slot = { parentNode: { removeChild: (el) => weg.push(el) } };
  const ctx = {
    document: { body: {}, currentScript: null, getElementById: (id) => (id === "canet-slot" ? slot : null), createElement: () => { throw new Error("mag niets bouwen"); }, addEventListener() {} },
    location: { hostname: "nieuws.infofrankrijk.com" },
    window: { top: {} },
  };
  ctx.window.self = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(bron, ctx);
  assert.deepEqual(weg, [slot]);
});
