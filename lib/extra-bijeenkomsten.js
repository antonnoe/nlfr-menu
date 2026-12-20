// Extra Café Jeudi-bijeenkomsten buiten het wekelijkse schema: een lijst van
// datum, titel, begin en eind (Parijse tijd). Zo'n bijeenkomst staat in de
// banner vanaf twee dagen ervoor tot de eindtijd, ook als de wekelijkse uit
// staat (zie metExtra in lib/banner.js). Toevoegen of verwijderen: een regel
// in deze lijst, datum als JJJJ-MM-DD, tijden als UU:MM.
export const EXTRA_BIJEENKOMSTEN = [
  { datum: "2026-12-26", titel: "Café Jeudi du Matin", begin: "10:00", eind: "11:00" },
  { datum: "2027-01-01", titel: "Café Jeudi du Matin", begin: "10:00", eind: "11:00" },
];

// Donderdagen waarop Café Jeudi niet doorgaat. Telt overal alsof de datum in
// `overslaan` van het record staat (eerstvolgende bijeenkomst, banner, "ja" van
// de redactie), maar zonder iets op te slaan. Besluit eigenaar 20-12-2026.
export const VERVALLEN = ["2026-12-24", "2026-12-31"];
