// App principale - ValoreCapoLusso

function $(id){ return document.getElementById(id); }

function showView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  document.querySelectorAll(".navbtn").forEach(b=>b.classList.toggle("active", b.dataset.view===name));
  const v = $("view-"+name);
  if(v) v.classList.add("active");
  if(name==="history") renderHistory();
  if(name==="account") renderAccount();
}

document.querySelectorAll(".navbtn,.cta[data-view]").forEach(b=>{
  b.addEventListener("click", ()=> showView(b.dataset.view));
});

// populate brand select
const brandSel = $("brand");
Object.keys(BRANDS).sort().forEach(b=>{
  const o = document.createElement("option"); o.value=b; o.textContent=b; brandSel.appendChild(o);
});
// category select
const catSel = $("category");
CATEGORIES.forEach(c=>{ const o=document.createElement("option"); o.value=c; o.textContent=c; catSel.appendChild(o); });

// item select
const itemSel = $("itemSelect");
function populateItems(brand){
  itemSel.innerHTML = '<option value="">-- capo personalizzato --</option>';
  ITEMS.filter(i=>i.brand===brand).forEach(i=>{
    const o=document.createElement("option"); o.value=i.name; o.textContent=i.name+" ("+i.retail+"€)"; itemSel.appendChild(o);
  });
}
populateItems(brandSel.value);
brandSel.addEventListener("change", ()=> populateItems(brandSel.value));

itemSel.addEventListener("change", ()=>{
  const it = ITEMS.find(i=>i.brand===brandSel.value && i.name===itemSel.value);
  if(it){
    $("name").value = it.name;
    $("category").value = it.category;
    $("retail").value = it.retail;
    $("resale").value = it.resale;
    $("materials").value = it.materials;
    $("mfg").value = it.mfg;
  }
});

// eval form
$("evalForm").addEventListener("submit", e=>{
  e.preventDefault();
  const item = {
    brand: brandSel.value,
    name: $("name").value.trim() || "(capo personalizzato)",
    category: $("category").value,
    retail: Number($("retail").value),
    resale: $("resale").value ? Number($("resale").value) : null,
    materials: $("materials").value.trim(),
    mfg: $("mfg").value.trim()
  };
  if(!item.retail || item.retail<=0){ alert("Inserisci un prezzo valido."); return; }
  const res = evaluate(item);
  renderResult(res);
  // save to history if logged in
  saveHistory({ date:Date.now(), item, verdict:res.verdict, overall:res.scores.overall });
});

function renderResult(res){
  const r = $("result");
  r.classList.remove("hidden");
  const sc = res.scores;
  const altHtml = res.alternatives.length ? res.alternatives.map(a=>`
    <div class="alt">
      <div><div class="name">${a.brand} - ${a.name}</div><div class="meta">${a.category} · ${a.retail}€ · qualità ${a.sc.overall}/100 · resell ${a.resale}€</div></div>
      <div class="meta">Valore/€: ${(a.sc.overall/a.retail*100).toFixed(1)}</div>
    </div>`).join("") : "<p class='hint'>Nessuna alternativa più economica trovata.</p>";
  const smartHtml = res.smart.length ? res.smart.map(s=>`<li><b>${s.brand}</b>: ${s.reason}</li>`).join("") : "";
  r.innerHTML = `
    <h3>${res.item.brand} - ${res.item.name}</h3>
    <div class="verdict" style="background:${verdictColor(res.verdict)}">${verdictLabel(res.verdict)}</div>
    <p><b>Punteggio complessivo:</b> ${sc.overall}/100 · <b>Prezzo:</b> ${res.item.retail}€ · <b>Mediana categoria:</b> ${Math.round(res.median)}€ · <b>Indice valore:</b> ${res.valueIndex}</p>
    <div class="scorecard">
      <div class="score"><div class="val">${sc.materials}</div><div class="lbl">Materiali</div></div>
      <div class="score"><div class="val">${sc.manufacturing}</div><div class="lbl">Manifattura</div></div>
      <div class="score"><div class="val">${sc.history}</div><div class="lbl">Storia marchio</div></div>
      <div class="score"><div class="val">${sc.retention}</div><div class="lbl">Valore nel tempo</div></div>
      <div class="score"><div class="val">${sc.resale}</div><div class="lbl">Prezzo usato</div></div>
    </div>
    <h4>Perché</h4>
    <ul class="reasons">${res.reasons.map(x=>`<li>${x}</li>`).join("")}</ul>
    <h4>Alternative migliori (qualità simile, prezzo inferiore)</h4>
    <div class="alt-list">${altHtml}</div>
    ${smartHtml ? `<h4>Marchi intelligenti da considerare</h4><ul class="reasons">${smartHtml}</ul>` : ""}
  `;
  r.scrollIntoView({behavior:"smooth"});
}

// account
function renderAccount(){
  const u = currentUser();
  const st = $("accountStatus");
  if(u){ st.textContent = "Connesso come " + u.username; }
  else { st.textContent = "Non connesso."; }
}

$("loginForm").addEventListener("submit", async e=>{
  e.preventDefault();
  try {
    await login($("lUser").value, $("lPass").value);
    alert("Accesso riuscito.");
    renderAccount();
  } catch(err){ alert(err.message); }
});

$("regForm").addEventListener("submit", async e=>{
  e.preventDefault();
  try {
    await register($("rUser").value, $("rPass").value);
    alert("Registrazione riuscita.");
    renderAccount();
  } catch(err){ alert(err.message); }
});

// logout button injected
const lo = document.createElement("button");
lo.className="cta secondary"; lo.textContent="Esci";
lo.style.marginTop="10px";
lo.addEventListener("click", ()=>{ logout(); renderAccount(); alert("Disconnesso."); });
document.querySelector("#view-account").appendChild(lo);

function renderHistory(){
  const list = $("historyList");
  const empty = $("historyEmpty");
  const items = getHistory();
  if(!items.length){ list.innerHTML=""; empty.style.display="block"; return; }
  empty.style.display="none";
  list.innerHTML = items.map(h=>`
    <div class="hist-item">
      <b>${h.item.brand} - ${h.item.name}</b> · ${h.item.retail}€
      <span style="color:${verdictColor(h.verdict)};font-weight:700;margin-left:8px;">${verdictLabel(h.verdict)}</span>
      <div style="font-size:.85rem;color:#6b6b6b;">Qualità ${h.overall}/100 · ${new Date(h.date).toLocaleString("it-IT")}</div>
    </div>`).join("");
}

// init
showView("home");