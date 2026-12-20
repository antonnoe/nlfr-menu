// Extra bijeenkomsten ("Café Jeudi du Matin" 26-12-2026 en 01-01-2027): vanaf
// twee dagen ervoor tot de eindtijd in de banner, ook als de wekelijkse uit
// staat; bij een aanstaande donderdag wint wat het eerst begint.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { STANDAARD, effectieveStand, metExtra, actieveExtra, bannerHTML } from "../lib/banner.js";
import { EXTRA_BIJEENKOMSTEN } from "../lib/extra-bijeenkomsten.js";

const UIT = { ...STANDAARD, aan: false, aanTot: null };
const DON24 = { ...STANDAARD, aan: true, aanTot: "2026-12-24" };
const DON31 = { ...STANDAARD, aan: true, aanTot: "2026-12-31" };
// Parijse tijd in december/januari = UTC+1
const p = (d, t) => new Date(d + "T" + t + ":00+01:00");

test("de lijst bevat de twee afgesproken data", () => {
  assert.deepEqual(EXTRA_BIJEENKOMSTEN.map((x) => [x.datum, x.begin, x.eind, x.titel]), [
    ["2026-12-26", "10:00", "11:00", "Café Jeudi du Matin"],
    ["2027-01-01", "10:00", "11:00", "Café Jeudi du Matin"],
  ]);
});

test("voor het venster: niets, banner blijft zoals hij was (uit)", () => {
  assert.equal(actieveExtra(p("2026-12-23", "23:59")), null);
  assert.equal(metExtra(UIT, p("2026-12-23", "23:59")), UIT);
  assert.equal(bannerHTML(metExtra(UIT, p("2026-12-23", "23:59")), p("2026-12-23", "23:59")), "");
});

test("twee dagen ervoor vanaf 00:00 Parijs: de extra staat er, ook als de wekelijkse uit staat", () => {
  const nu = p("2026-12-24", "00:00");
  const r = metExtra(UIT, nu);
  assert.equal(effectieveStand(r, nu).aan, true);
  assert.equal(effectieveStand(r, nu).datum, "2026-12-26");
  const h = bannerHTML(r, nu);
  assert.match(h, /Café Jeudi du Matin/);
  assert.match(h, /Zaterdag 26 december van 10:00 tot 11:00/);
  assert.doesNotMatch(h, /\+\/-/);
  assert.match(h, /https:\/\/meet\.google\.com\/gea-tjsy-gwk/);
  assert.match(h, /ENTREZ/);
});

test("tijdzone: 23:30 UTC op 23 december is al 00:30 Parijs op 24 december", () => {
  assert.ok(actieveExtra(new Date("2026-12-23T23:30:00Z")));
  assert.equal(actieveExtra(new Date("2026-12-23T22:59:00Z")), null);
});

test("op de dag zelf tot de eindtijd, daarna weg", () => {
  assert.ok(actieveExtra(p("2026-12-26", "10:30")));
  assert.ok(actieveExtra(p("2026-12-26", "10:59")));
  assert.equal(actieveExtra(p("2026-12-26", "11:00")), null);
  assert.equal(bannerHTML(metExtra(UIT, p("2026-12-26", "11:00")), p("2026-12-26", "11:00")), "");
  assert.equal(actieveExtra(p("2026-12-27", "09:00")), null);
});

test("donderdag 24 december: de donderdag begint eerst, na 19:30 komt de extra", () => {
  const ochtend = p("2026-12-24", "09:00");
  assert.equal(metExtra(DON24, ochtend), DON24, "onveranderd: de gewone donderdag");
  assert.match(bannerHTML(metExtra(DON24, ochtend), ochtend), /Donderdag 24 december van 18:00 tot \+\/- 19:30/);
  const avond = p("2026-12-24", "18:45");
  assert.equal(metExtra(DON24, avond), DON24);
  const laat = p("2026-12-24", "19:30");
  const r = metExtra(DON24, laat);
  assert.equal(r.titel, "Café Jeudi du Matin");
  assert.match(bannerHTML(r, laat), /Zaterdag 26 december/);
  assert.equal(metExtra(DON24, p("2026-12-25", "12:00")).titel, "Café Jeudi du Matin");
});

test("donderdag 31 december en vrijdag 1 januari: jaarwisseling", () => {
  assert.equal(actieveExtra(p("2026-12-29", "23:59")), null);
  assert.equal(actieveExtra(p("2026-12-30", "00:00")).datum, "2027-01-01");
  assert.equal(metExtra(DON31, p("2026-12-31", "12:00")), DON31, "donderdag eerst");
  const na = metExtra(DON31, p("2026-12-31", "20:00"));
  assert.equal(na.titel, "Café Jeudi du Matin");
  assert.match(bannerHTML(na, p("2026-12-31", "20:00")), /Vrijdag 1 januari van 10:00 tot 11:00/);
  assert.ok(actieveExtra(p("2027-01-01", "10:59")));
  assert.equal(actieveExtra(p("2027-01-01", "11:00")), null);
  assert.equal(actieveExtra(p("2027-01-02", "09:00")), null);
});

test("de wekelijkse werking verandert niet: geen extra in beeld geeft hetzelfde object terug", () => {
  const nu = p("2026-09-07", "12:00");
  const rec = { ...STANDAARD, aan: true, aanTot: "2026-09-10" };
  assert.equal(metExtra(rec, nu), rec);
});

test("ongeldige regels in de lijst breken niets", () => {
  const nu = p("2026-12-25", "12:00");
  assert.equal(actieveExtra(nu, [null, { datum: "x" }, { datum: "2026-12-26", titel: "", begin: "10:00", eind: "11:00" }, { datum: "2026-12-26", titel: "A", begin: "11:00", eind: "10:00" }]), null);
  assert.equal(metExtra(UIT, nu, []), UIT);
});

test("het record zelf wordt nooit aangepast", () => {
  const rec = JSON.parse(JSON.stringify(UIT));
  metExtra(rec, p("2026-12-25", "12:00"));
  assert.deepEqual(rec, UIT);
});

test("GET /api/banner: extra in beeld, oude velden aanwezig, uit buiten het venster", async () => {
  delete process.env.KV_REST_API_URL; delete process.env.KV_REST_API_TOKEN;
  const mod = await import("../api/banner.js?t=" + Math.random());
  const aanroep = async () => { const res = { _json: null, setHeader() {}, status() { return this; }, json(o) { this._json = o; return this; }, end() {} }; await mod.default({ method: "GET", headers: {} }, res); return res._json; };
  const echteDate = globalThis.Date;
  const vast = (iso) => { const t = new echteDate(iso).getTime(); globalThis.Date = class extends echteDate { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; };
  try {
    vast("2026-12-25T11:00:00Z");
    const j = await aanroep();
    assert.equal(j.aan, true);
    assert.equal(j.datum, "2026-12-26");
    assert.equal(j.titel, "Café Jeudi du Matin");
    assert.equal(j.datumtekst, "Zaterdag 26 december van 10:00 tot 11:00");
    assert.deepEqual(j.wekelijks, { weekdag: 6, begin: "10:00", eind: "11:00" });
    assert.equal(j.knop.url, "https://meet.google.com/gea-tjsy-gwk");
    assert.equal(j.aanIngesteld, JSON.parse(fs.readFileSync(new URL("../banner.json", import.meta.url), "utf8")).aan);
    assert.ok(j.extra && j.extra.datum === "2026-12-26");
    vast("2026-12-20T11:00:00Z");
    const k = await aanroep();
    assert.equal(k.aan, false);
    assert.equal(k.titel, "Café Jeudi");
    assert.equal(k.extra, undefined);
  } finally { globalThis.Date = echteDate; }
});
