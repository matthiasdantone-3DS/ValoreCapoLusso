// Motore di valutazione - ValoreCapoLusso

function brandScore(brandName){ return BRANDS[brandName] || null; }

function itemOverall(item){
  const b = brandScore(item.brand);
  if(!b) return 50;
  const resaleRatio = item.resale && item.retail ? Math.min(100, (item.resale/item.retail)*100) : b.scores.retention;
  const retention = Math.round((b.scores.retention + resaleRatio)/2);
  const w = { materials:0.25, manufacturing:0.25, history:0.15, retention:0.20, resale:0.15 };
  const resaleScore = resaleRatio;
  const overall = Math.round(
    b.scores.materials*w.materials +
    b.scores.manufacturing*w.manufacturing +
    b.scores.history*w.history +
    retention*w.retention +
    resaleScore*w.resale
  );
  return { overall, materials:b.scores.materials, manufacturing:b.scores.manufacturing, history:b.scores.history, retention, resale:resaleScore, resaleRatio };
}

function categoryMedian(cat){
  const prices = ITEMS.filter(i=>i.category===cat).map(i=>i.retail).sort((a,b)=>a-b);
  if(!prices.length) return 1000;
  const mid = Math.floor(prices.length/2);
  return prices.length%2 ? prices[mid] : (prices[mid-1]+prices[mid])/2;
}

function evaluate(item){
  const sc = itemOverall(item);
  const med = categoryMedian(item.category);
  const priceRatio = item.retail / med;
  const valueIndex = sc.overall / Math.max(0.5, priceRatio);
  // verdict
  let verdict = "dipende";
  const reasons = [];
  if(sc.overall >= 82 && sc.retention >= 70 && valueIndex >= 0.85){ verdict="vale"; }
  else if(sc.overall < 62 || sc.retention < 48 || valueIndex < 0.45){ verdict="non vale"; }
  else { verdict="dipende"; }

  // reasons
  if(sc.materials >= 90) reasons.push("Materiali di livello eccellente.");
  else if(sc.materials < 75) reasons.push("Materiali nella media, non giustificano un prezzo alto.");
  if(sc.manufacturing >= 90) reasons.push("Manifattura artigianale o di alta precisione.");
  else if(sc.manufacturing < 78) reasons.push("Produzione industriale, meno valore percepito.");
  if(sc.history >= 90) reasons.push("Marchio con storia e riconoscibilità forti.");
  if(sc.retention >= 80) reasons.push("Tiende bene il valore nel tempo (buon resell).");
  else if(sc.retention < 55) reasons.push("Perde valore rapidamente sul mercato secondario.");
  if(priceRatio > 1.5) reasons.push("Prezzo ben sopra la media della categoria.");
  if(priceRatio < 0.7) reasons.push("Prezzo sotto la media della categoria.");
  if(item.resale && item.retail && (item.resale/item.retail) >= 1) reasons.push("Prezzo dell'usato pari o superiore al nuovo: ottimo segnale.");

  // alternatives
  const alts = ITEMS
    .filter(i => i.category===item.category && i.brand!==item.brand)
    .map(i => ({...i, sc:itemOverall(i)}))
    .filter(i => i.sc.overall >= sc.overall - 6 && i.retail < item.retail*0.9)
    .sort((a,b) => (b.sc.overall/b.retail) - (a.sc.overall/a.retail))
    .slice(0,6);

  // smart brand suggestions
  const smart = SMART_ALTS.filter(s => {
    const b = BRANDS[s.brand];
    return b && b.scores.materials >= sc.materials - 8;
  }).slice(0,4);

  return {
    item, scores:sc, median:med, priceRatio, valueIndex:Math.round(valueIndex*100)/100,
    verdict, reasons, alternatives:alts, smart
  };
}

function verdictLabel(v){
  return v==="vale" ? "VALE IL PREZZO" : v==="non vale" ? "NON VALE IL PREZZO" : "DIPENDE";
}
function verdictColor(v){
  return v==="vale" ? "#1e7e34" : v==="non vale" ? "#c0392b" : "#b7791f";
}