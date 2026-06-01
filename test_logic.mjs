// Spiegelt die compute()-Logik aus index.html exakt wider und testet sie.
const BASE = { requests: 44000, pages: 3000, infra: 55, ocr: 5 };
const PAGE_EXP = 0.85;
const MODELS = {
  gpt5mini: 90, gemini: 110, gpt55: 1500
};

function compute(s, modelId) {
  const requests = s.users * s.reqPerUserDay * s.workdays;
  const pages = s.docs * s.pagesPerDoc;
  const rReq = requests / BASE.requests;
  const rPag = pages / BASE.pages;
  const rPagSub = Math.pow(rPag, PAGE_EXP);
  const db = 10 + 15 * rPagSub;
  const host = 8 + 12 * rReq;
  const stor = 1 + 4 * rPagSub;
  const mon = 4 + 1 * rReq;
  const infra = db + host + stor + mon;
  const api = MODELS[modelId] * rReq;
  const ocr = BASE.ocr * rPag;
  return { requests, pages, db, host, stor, mon, infra, api, total: infra + api, ocr };
}

const r2 = (n) => Math.round(n * 100) / 100;
let pass = 0, fail = 0;
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}  ${detail}`); }
}

const baseline = { users:100, reqPerUserDay:20, workdays:22, docs:100, pagesPerDoc:30 };

console.log("\n=== 1. Baseline reproduziert PDF-Eckdaten ===");
const b = compute(baseline, "gpt5mini");
check("Anfragen/Monat = 44.000", b.requests === 44000, `=${b.requests}`);
check("Seiten gesamt = 3.000", b.pages === 3000, `=${b.pages}`);
check("Datenbank = 25 €", r2(b.db) === 25, `=${r2(b.db)}`);
check("Hosting = 20 €", r2(b.host) === 20, `=${r2(b.host)}`);
check("Speicher = 5 €", r2(b.stor) === 5, `=${r2(b.stor)}`);
check("Monitoring = 5 €", r2(b.mon) === 5, `=${r2(b.mon)}`);
check("Summe Infrastruktur = 55 €", r2(b.infra) === 55, `=${r2(b.infra)}`);
check("API GPT-5 mini = 90 €", r2(b.api) === 90, `=${r2(b.api)}`);
check("Gesamt/Monat = 145 €", r2(b.total) === 145, `=${r2(b.total)}`);
check("OCR einmalig = 5 €", r2(b.ocr) === 5, `=${r2(b.ocr)}`);

console.log("\n=== 2. Modellvergleich reproduziert PDF (Gesamt inkl. 55€ Infra) ===");
check("Gemini gesamt = 165 €", Math.round(compute(baseline,"gemini").total) === 165, `=${Math.round(compute(baseline,"gemini").total)}`);
check("GPT-5.5 gesamt = 1.555 €", Math.round(compute(baseline,"gpt55").total) === 1555, `=${Math.round(compute(baseline,"gpt55").total)}`);
check("API-Reihenfolge mini<gemini<gpt55", b.api < compute(baseline,"gemini").api && compute(baseline,"gemini").api < compute(baseline,"gpt55").api);

console.log("\n=== 3. Slider-Extreme: keine NaN/negativ/Infinity ===");
const SLIDERS = {
  users:[1,1000], reqPerUserDay:[1,100], workdays:[1,31], docs:[1,5000], pagesPerDoc:[1,200]
};
let extremeOK = true, extremeDetail = "";
function sane(v){ return Number.isFinite(v) && v >= 0; }
// Min-Ecke
{
  const s = {users:1,reqPerUserDay:1,workdays:1,docs:1,pagesPerDoc:1};
  for (const m of Object.keys(MODELS)){ const r=compute(s,m); for (const [k,v] of Object.entries(r)){ if(!sane(v)){extremeOK=false;extremeDetail=`min/${m}/${k}=${v}`;} } }
}
// Max-Ecke
{
  const s = {users:1000,reqPerUserDay:100,workdays:31,docs:5000,pagesPerDoc:200};
  for (const m of Object.keys(MODELS)){ const r=compute(s,m); for (const [k,v] of Object.entries(r)){ if(!sane(v)){extremeOK=false;extremeDetail=`max/${m}/${k}=${v}`;} } }
}
check("Alle Werte endlich & >=0 an Min/Max-Ecken", extremeOK, extremeDetail);

// Min-Ecke: Infra darf nie unter den fixen Sockel fallen (10+8+1+4=23)
{
  const s = {users:1,reqPerUserDay:1,workdays:1,docs:1,pagesPerDoc:1};
  const r = compute(s,"gpt5mini");
  check("Infra-Sockel >= 23 € bei Minimum", r.infra >= 23 - 1e-9, `=${r2(r.infra)}`);
}

console.log("\n=== 4. Monotonie: mehr Input => nie weniger Kosten ===");
function totalFor(over){ return compute({...baseline, ...over}, "gpt5mini").total; }
check("Nutzer↑ erhöht Kosten", totalFor({users:200}) > totalFor({users:100}));
check("Anfragen/Tag↑ erhöht Kosten", totalFor({reqPerUserDay:40}) > totalFor({reqPerUserDay:20}));
check("Dokumente↑ erhöht Kosten", totalFor({docs:200}) > totalFor({docs:100}));
check("Arbeitstage↑ erhöht Kosten", totalFor({workdays:31}) > totalFor({workdays:22}));
// strenge Monotonie über docs-Bereich
let mono = true, prev = -1;
for (let d=1; d<=5000; d+=50){ const t = compute({...baseline, docs:d},"gpt5mini").total; if (t < prev) mono=false; prev=t; }
check("Kosten monoton steigend über docs 1..5000", mono);

console.log("\n=== 5. Unterlinearität der Dokument-Skalierung ===");
// Verdopplung der Dokumente darf den dok-abhängigen Anteil NICHT verdoppeln
const t100 = compute({...baseline, docs:100},"gpt5mini");
const t200 = compute({...baseline, docs:200},"gpt5mini");
const docPart100 = t100.db + t100.stor;          // dok-abhängiger Infra-Anteil
const docPart200 = t200.db + t200.stor;
check("Dok-Anteil bei x2 Dokumenten < x2 (unterlinear)", docPart200 < 2*docPart100, `100=${r2(docPart100)} 200=${r2(docPart200)}`);
check("Dok-Anteil steigt aber spürbar (>x1.3)", docPart200 > 1.3*docPart100, `ratio=${r2(docPart200/docPart100)}`);
// OCR bleibt proportional
check("OCR ist proportional (x2 Dok => x2 OCR)", Math.abs(compute({...baseline,docs:200},"gpt5mini").ocr - 2*t100.ocr) < 1e-9);

console.log("\n=== 6. Referenztabelle (GPT-5 mini, 30 S./Dok) ===");
for (const d of [100,200,500,1000,2000,5000]){
  const r = compute({...baseline, docs:d},"gpt5mini");
  console.log(`  ${String(d).padStart(4)} Dok  ->  ${r2(r.total).toFixed(2).padStart(7)} €/Mon   (Infra ${r2(r.infra).toFixed(1)}€, OCR einmalig ${r2(r.ocr).toFixed(1)}€)`);
}

console.log(`\n=== ERGEBNIS: ${pass} bestanden, ${fail} fehlgeschlagen ===\n`);
process.exit(fail ? 1 : 0);
