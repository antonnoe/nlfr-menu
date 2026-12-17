// Mededeling verhuizing: alleen op NING-pagina's van www.nederlanders.fr en nederlanders.fr, weg vanaf 20-12-2026.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const bron = readFileSync(new URL("../canet.js", import.meta.url), "utf8");
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(bron, ctx);
const m = ctx.window.canet.mededeling;

const ning = { getElementById: (id) => (["xg_body", "xg_head", "xg_ad_above_header"].includes(id) ? {} : null) };
const nieuw = { getElementById: () => null };
const dag = (s) => new Date(s);

test("alleen de twee nederlanders.fr-hosts, per host bewezen", () => {
  const nu = dag("2026-12-18T10:00:00Z");
  for (const h of ["www.nederlanders.fr", "nederlanders.fr", "WWW.Nederlanders.fr"]) assert.equal(m.actief(h, ning, nu), true, h);
  for (const h of ["infofrankrijk.com", "www.infofrankrijk.com", "nieuws.infofrankrijk.com", "infopoche.fr", "dossierfrankrijk.nl",
    "www.cafeclaude.fr", "cafeclaude.fr", "nedergids.nl", "www.communitiesabroad.com", "nederlandersfr.ning.com", "localhost", ""])
    assert.equal(m.actief(h, ning, nu), false, h);
});

test("niet-NING-pagina (nieuw platform): geen balk", () => {
  assert.equal(m.actief("www.nederlanders.fr", nieuw, dag("2026-12-19T10:00:00Z")), false);
});

test("weg vanaf 20-12-2026 (Parijs)", () => {
  assert.equal(m.actief("www.nederlanders.fr", ning, dag("2026-12-19T22:30:00Z")), true);
  assert.equal(m.actief("www.nederlanders.fr", ning, dag("2026-12-19T23:00:00Z")), false);
  assert.equal(m.actief("www.nederlanders.fr", ning, dag("2027-01-05T12:00:00Z")), false);
});

test("tekst: zaterdag 19-12 begint met Vandaag", () => {
  assert.equal(m.regel(dag("2026-12-17T10:00:00Z")), "Zaterdag 19 december verhuist Nederlanders.fr naar een nieuw huis, op hetzelfde adres.");
  assert.equal(m.regel(dag("2026-12-19T09:00:00Z")), "Vandaag verhuist Nederlanders.fr naar een nieuw huis, op hetzelfde adres.");
});

test("geen tracking of cookies in de mededeling", () => {
  const blok = bron.slice(bron.indexOf("Mededeling verhuizing"), bron.indexOf("function plaats()"));
  assert.ok(!/cookie|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon/.test(blok.replace(/geen cookies/g, "")));
});

test("uitleg v2: kopjes, 'nu al' en 'tot zaterdag' vervallen op de verhuisdag", () => {
  const voor = m.uitleg(dag("2026-12-17T10:00:00Z"));
  assert.equal(voor.map((u) => u.kop).join("|"), ["Inloggen kan nu al", "Veiliger zonder wachtwoord", "Je gegevens"].join("|"));
  assert.match(voor[0].tekst, /tot zaterdag nog gewoon hier/);
  const dagu = m.uitleg(dag("2026-12-19T09:00:00Z"));
  assert.equal(dagu[0].kop, "Zo log je in");
  assert.doesNotMatch(dagu[0].tekst, /zaterdag/);
});
