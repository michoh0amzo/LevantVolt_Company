'use strict';
const form = document.querySelector('#quote');
const field = name => form.elements.namedItem(name);
const status = document.querySelector('#status');
const lines = document.querySelector('#lines');
const taxes = document.querySelector('#taxes');
const el = (tag, text) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; };
function input(value, type = 'text') { const n = el('input'); n.type = type; n.value = value; if (type === 'number') { n.min = '0'; n.step = 'any'; } return n; }
function removeButton(row) { const b = el('button', 'Remove'); b.type = 'button'; b.className = 'secondary'; b.onclick = () => {const crewRow=row.parentElement?.id==='crew';row.remove();if(row.tagName==='TR')filterItems();if(crewRow)clearSchedule();}; return b; }
// Editable estimate rows, including labour and other direct costs.
function addLine(item = {}) {
  const row = el('tr'); const kind = el('select');
  for (const [value, text] of [['material','Material'],['labour','Labour'],['other','Other cost']]) { const option = el('option',text); option.value = value; kind.append(option); }
  kind.value = item.labour?'labour':(item.material??true)?'material':'other';
  const nameBox=el('textarea');nameBox.rows=2;nameBox.value=item.name??'';nameBox.setAttribute('aria-label','Item name');
  const fields=[nameBox,input(item.unit??'unit'),input(item.quantity??1,'number'),input(item.unitCost??0,'number'),kind];
  ['Item name','Unit','Quantity','Unit price','Cost category'].forEach((label,i)=>fields[i].setAttribute('aria-label',label));
  for(const node of fields){const cell=el('td');cell.append(node);row.append(cell);}
  const total=el('td');total.className='line-total';row.append(total);
  const remove=removeButton(row);remove.textContent='×';remove.className='remove-item';remove.title='Remove item';remove.setAttribute('aria-label','Remove item');const action=el('td');action.append(remove);row.append(action);
  lines.append(row);
  filterItems();
  return row;
}
function addTax(tax = {}) {
  const row=el('div'); row.className='tax'; const name=input(tax.name ?? 'Tax'); const rate=input(tax.rate ?? 0,'number');
  const label=el('label','Compound'); const check=input('','checkbox'); check.checked=tax.compound ?? false; label.append(check);
  row.append(name,rate,label,removeButton(row)); taxes.append(row);
}
function data() {
  const q={}; for(const name of ['company','country','currency','language','client','description']) q[name]=field(name).value.trim();
  q.currency=q.currency.toUpperCase(); for(const name of ['waste','overhead','contingency','profit','decimals']) q[name]=Number(field(name).value);
  q.lines=[...lines.rows].map(row=>{const [name,unit,quantity,unitCost,kind]=row.querySelectorAll('textarea,input,select'); return {name:name.value.trim(),unit:unit.value,quantity:Number(quantity.value),unitCost:Number(unitCost.value),material:kind.value==='material',labour:kind.value==='labour'};});
  q.taxes=[...taxes.children].map(row=>{const [name,rate,compound]=row.querySelectorAll('input');return {name:name.value.trim(),rate:Number(rate.value),compound:compound.checked};}); return q;
}
async function api(path, body) { const res=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); const result=await res.json().catch(()=>({})); if(!res.ok) throw Error(result.error || (res.status===404?'Request not found or access code incorrect.':'Request failed ('+res.status+').')); return result; }
const money=(n,q)=>new Intl.NumberFormat(undefined,{minimumFractionDigits:q.decimals,maximumFractionDigits:q.decimals}).format(n)+' '+q.currency;
function renderTotals(container,t,q){container.replaceChildren(); const rows=[['Materials',t.materials],['Labour / other',t.other],['Waste',t.waste],['Overhead',t.overhead],['Contingency',t.contingency],['Profit markup',t.profit],['Subtotal',t.subtotal],...t.taxes.map(x=>[x.name,x.amount]),['Total',t.total]];for(const [label,value] of rows){const r=el('div');r.className='amount'+(label==='Total'?' grand':'');r.append(el('span',label),el('strong',money(value,q)));container.append(r);}}
async function calculate(save=false){if(!form.reportValidity())return;if([...lines.rows].some(r=>r.querySelectorAll('textarea,input')[3].value===''))throw Error('Fill in missing unit costs before calculating.');const q=data();const t=await api('/api/calculate',q);renderTotals(document.querySelector('#totals'),t,q);const budget=Number($('budget').value);renderBudget(t.total,budget,q);$('budgetNotice').textContent=budget>0?(t.total>budget?'Over budget by '+money(t.total-budget,q)+'. Review optional work and supplier alternatives.':'Within budget; remaining '+money(budget-t.total,q)):'No budget specified.';if(save){const r=await api('/api/projects',project());$('trackId').value=r.id;$('trackToken').value=r.token;status.textContent='Submitted for company review. Copy your request ID and private access code from Track your request.';$('tracking').textContent='Request pending. Store your code securely.';}else status.textContent='Preliminary estimate only.';return {q,t};}
function error(e){status.textContent=e.message;}
form.onsubmit=e=>{e.preventDefault();calculate().catch(error);};
document.querySelector('#save').onclick=()=>calculate(true).catch(error);
document.querySelector('#add').onclick=()=>addLine();
// The planner separates clarification, scope selection and pricing.
const $ = id => document.getElementById(id);
function filterItems(){
  const query=normalizeText($('itemSearch').value), type=$('itemType').value, sort=$('itemSort').value;
  const rows=[...lines.rows]; if(sort)rows.sort((a,b)=>{
    const aa=a.querySelectorAll('textarea,input'),bb=b.querySelectorAll('textarea,input');
    return sort==='name'?aa[0].value.localeCompare(bb[0].value): (Number(aa[3].value)-Number(bb[3].value))*(sort==='high'?-1:1);
  });
  let count=0,direct=0;
  for(const row of rows){if(sort)lines.append(row);row.hidden=!!(query&&!normalizeText(row.cells[0].querySelector('textarea').value).includes(query)||type&&row.querySelector('select').value!==type);if(!row.hidden)count++;const f=row.querySelectorAll('textarea,input');const amount=Number(f[2].value)*Number(f[3].value);if(Number.isFinite(amount))direct+=amount;row.querySelector('.line-total').textContent=Number.isFinite(amount)?amount.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'—';}
  $('itemCount').textContent=count+' / '+rows.length+' items';$('directTotal').textContent=direct.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})+' '+field('currency').value;
}
function normalizeText(value){return String(value??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
for(const id of ['itemSearch','itemType','itemSort'])$(id).addEventListener('input',filterItems);
lines.addEventListener('change',filterItems);
lines.addEventListener('input',e=>{if(e.target.type==='number'){const row=e.target.closest('tr');const f=row.querySelectorAll('textarea,input');row.querySelector('.line-total').textContent=(Number(f[2].value)*Number(f[3].value)).toFixed(2);}});
$('showToken').onclick=()=>{const visible=$('trackToken').type==='password';$('trackToken').type=visible?'text':'password';$('showToken').textContent=visible?'Hide access code':'Show access code';$('showToken').setAttribute('aria-pressed',String(visible));};
$('copyTrack').onclick=async()=>{try{const id=$('trackId').value.trim(),token=$('trackToken').value.trim();if(!id||!token)throw Error('Enter both tracking credentials first.');await navigator.clipboard.writeText('Request ID: '+id+'\nPrivate access code: '+token);$('trackNotice').textContent='Credentials copied. Store them privately.';}catch(e){$('trackNotice').textContent=e.message;}};
let answers = [], packages = [], planInput = null, clarificationRounds = 0;
const normalizeQuestion = value => String(value ?? '').normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function intake(stage, selectedScope = '') {
  const q = data();
  return {country:q.country,language:q.language,description:q.description,currency:q.currency,
    location:$('location').value.trim(),answers:JSON.stringify({clarificationRounds, responses:answers}),selectedScope,stage};
}
function applyConstraints(r){
  if(Number.isInteger(r.maxWorkers)&&r.maxWorkers>=1&&r.maxWorkers<=100)$('maxWorkers').value=r.maxWorkers;
  if(typeof r.budget==='number'&&Number.isFinite(r.budget)&&r.budget>0)$('budget').value=r.budget;
  const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  if(iso(r.earliest))$('earliest').value=r.earliest;
  if(iso(r.deadline))$('deadline').value=r.deadline;
  else if(Number.isInteger(r.desiredWorkingDays)&&r.desiredWorkingDays>0&&r.desiredWorkingDays<=365){
    let d=new Date($('earliest').value+'T12:00:00Z'),left=r.desiredWorkingDays;
    if(!isNaN(d.getTime())){while(left>0){if(d.getUTCDay()!==0&&d.getUTCDay()!==6)left--;if(left)d.setUTCDate(d.getUTCDate()+1);} $('deadline').value=d.toISOString().slice(0,10);}
  }
  if(r.projectLocation&&normalizeText(r.projectLocation)!==normalizeText($('location').value)){
    if(!$('location').value.trim()||confirm('Use project location suggested by analysis: '+r.projectLocation+'?'))$('location').value=r.projectLocation;
  }
}
function collectAnswers() {
  for (const row of $('questions').children) {
    const answer = row.querySelector('input').value.trim() || 'Unknown';
    const previous = answers.find(a => normalizeQuestion(a.question) === normalizeQuestion(row.dataset.prompt));
    if (previous) previous.answer = answer;
    else answers.push({question:row.dataset.prompt,answer});
  }
}
function showQuestions(questions) {
  $('questions').replaceChildren(); $('clarify').hidden = !questions.length;
  for (const q of questions) {
    const label=el('label',q.prompt); label.dataset.prompt=q.prompt;
    const box=input(''); box.placeholder=q.hint || 'Your answer'; label.append(box); $('questions').append(label);
  }
}
function showPackages(items) {
  packages=items.map((p,i)=>({...p,id:p.id||'package-'+(i+1)})); $('packages').replaceChildren(); $('scope').hidden=!items.length;
  for (const p of packages) {
    const card=el('div'); card.className='package'; const label=el('label');
    const check=input('','checkbox'); check.checked=true;check.disabled=!!p.essential;
    check.onchange=()=>{try{enforcePackages();}catch(e){$('planNotes').textContent=e.message;}};
    label.append(check,el('strong',p.name+(p.essential?' · Essential / prerequisite':'')));
    card.append(label,el('p',p.description)); const ul=el('ul');
    for(const d of p.details || []) ul.append(el('li',d)); card.append(ul);if(p.dependsOn?.length)card.append(el('small','Requires: '+p.dependsOn.map(id=>packages.find(x=>x.id===id)?.name||id).join(', '))); $('packages').append(card);
  }
}
function enforcePackages(){
 const byId=new Map(packages.map((p,i)=>[p.id,{p,i}]));
 if(byId.size!==packages.length)throw Error('Duplicate package identifiers. Analyze again.');
 const checked=new Set(),visiting=new Set();
 function visit(id){if(visiting.has(id))throw Error('Circular scope dependency. Analyze again.');if(checked.has(id))return;const item=byId.get(id);if(!item)throw Error('Unknown prerequisite: '+id);visiting.add(id);for(const dep of item.p.dependsOn||[])visit(dep);visiting.delete(id);checked.add(id);}
 packages.forEach((p,i)=>{if(p.essential||$('packages').children[i].querySelector('input').checked)visit(p.id);});
 for(const id of checked)$('packages').children[byId.get(id).i].querySelector('input').checked=true;
 return packages.filter(p=>checked.has(p.id));
}
async function plan(button, reset) {
  button.disabled=true;
  try {
    if(reset){answers=[]; clarificationRounds=0; planInput=null; showQuestions([]); showPackages([]); $('planNotes').textContent='';}
    else collectAnswers();
    const nextRound = reset ? 0 : clarificationRounds + 1;
    const request=intake('plan');
    request.answers=JSON.stringify({clarificationRounds:nextRound,responses:answers});
    if(!request.description || !request.country || !/^[A-Z]{3}$/.test(request.currency)) throw Error('Enter a project, country and three-letter currency.');
    $('advice').textContent='Analyzing project requirements…';
    const r=await api('/api/intake',request);
    const answered = new Set(answers.map(a => normalizeQuestion(a.question)));
    const seen = new Set();
    const pending = r.questions.filter(q => {
      const key = normalizeQuestion(q.prompt);
      if (!key || answered.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    clarificationRounds=nextRound;
    applyConstraints(r);
    planInput={...request,location:$('location').value.trim()};
    const notes=[r.summary,...r.warnings];
    if(clarificationRounds>=2 && r.packages.length && pending.length){
      notes.push('Clarification limit reached. Remaining information must be verified before company approval: '+pending.map(q=>q.prompt).join('; '));
    }
    $('advice').textContent=notes.join('\n');
    showQuestions(clarificationRounds>=2 && r.packages.length ? [] : pending);
    showPackages(r.packages);
  } catch(e){$('advice').textContent=e.message;} finally{button.disabled=false;}
}
$('ai').onclick=e=>plan(e.currentTarget,true);
$('refine').onclick=e=>plan(e.currentTarget,false);
$('estimate').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;
  try {
    if($('questions').children.length) throw Error('Answer or mark the remaining questions Unknown, then update the analysis first.');
    const selected=enforcePackages();
    if(!selected.length) throw Error('Choose at least one work package.');
    if(packages.some(p=>p.essential&&!selected.includes(p))&&!confirm('Essential work was excluded. Continue with an incomplete scope?'))return;
    const request=intake('estimate',JSON.stringify(selected));
    if(!planInput || ['description','country','currency','location','language'].some(k=>request[k]!==planInput[k]))throw Error('Project details changed. Analyze the project again first.');
    $('planNotes').textContent='Estimating selected scope…'; const r=await api('/api/intake',request);
    if(r.questions.length){$('planNotes').textContent='Unresolved information: '+r.questions.map(q=>q.prompt).join('; ')+'. Review before company approval.'; if(!r.lines.length)return;}
    if(!r.lines.length)throw Error('No estimate items returned. Review your scope.');
    if([...lines.rows].some(row=>row.cells[0].querySelector('textarea').value.trim()) && !confirm('Replace the current estimate rows with the selected project scope?'))return;
    lines.replaceChildren();
    for(const item of r.lines){const row=addLine(item);row.title=item.basis || 'AI planning allowance; verify locally'; if(item.unitCost==null)row.querySelectorAll('textarea,input')[3].value='';}
    filterItems();
    $('crew').replaceChildren();(r.workforce||[]).forEach(addCrew);clearSchedule();
    $('planNotes').textContent=[r.summary,r.schedule,...r.warnings,...r.questions.map(q=>'To verify: '+q.prompt),'AI prices are unverified planning allowances. Fill in missing unit costs and verify every quantity and price.'].filter(Boolean).join('\n');
    $('lines').scrollIntoView({behavior:'smooth',block:'center'});
  }catch(err){$('planNotes').textContent=err.message;}finally{b.disabled=false;}
};
// Supplier records are managed by the company, never invented by AI.
function link(label,url){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
// Candidate matching is advisory: a customer must confirm product specifications and units.
const aliases=[['cable electrique','electrical cable','wiring'],['prise electrique','prises electriques','electrical outlet'],['disjoncteur','disjoncteurs','circuit breaker'],['eclairage','encastre led','encastres led','spot led','spots led','led spotlight'],['carrelage','floor tiles','ceramic tiles'],['colle a carrelage','tile adhesive','thinset'],['joint de carrelage','grout'],['enduit','filler','plaster'],['appret','primer'],['panneaux decoratifs en bois','wood wall panels'],['peinture','interior paint'],['armoire','armoires','kitchen cabinet'],['comptoir','countertop'],['evier','kitchen sink'],['robinet','kitchen faucet'],['panneau solaire','solar panel'],['batterie','battery'],['silicone','sealant']];
function terms(value){const n=normalizeText(value);const groups=aliases.filter(group=>group.some(a=>(' '+n+' ').includes(' '+a+' ')));const specific=groups.filter(g=>g!==aliases.find(a=>a[0]==='carrelage')||!groups.some(x=>['colle a carrelage','joint de carrelage'].includes(x[0])));return [n,...specific.flat()];}
function exactProduct(name,offer){const n=normalizeText(name),o=normalizeText(offer);if(n===o)return true;const a=terms(name).slice(1),b=terms(offer).slice(1);return a.length>0&&b.length>0&&a.some(x=>b.includes(x))&&!/\b(et|and|avec|with)\b/.test(n);}

function unitKey(v){const n=normalizeText(v);return ['piece','pieces','unite','unites','unit','units'].includes(n)?'piece':['m','metre','metres','meter','meters'].includes(n)?'m':['m2','m 2','metre carre','metres carres'].includes(n)?'m2':n;}
function areaMatch(area,location){const a=normalizeText(area), l=normalizeText(location);if(a==='worldwide')return true;return String(area).split(';').some(part=>{const city=normalizeText(part.split(',')[0]);return city==='worldwide'||!!city&&(' '+l+' ').includes(' '+city+' ');});}
$('matchSuppliers').onclick=async()=>{try{
  const [suppliers,products]=await Promise.all([api('/api/suppliers'),api('/api/products')]);
  const out=$('matches');out.replaceChildren();const q=data(),location=$('location').value.trim()+' '+q.country;
  for(const row of lines.rows){
    const [name,unit,quantity,cost,kind]=row.querySelectorAll('textarea,input,select');if(kind.value!=='material'||!name.value.trim())continue;
    const card=el('article');card.className='source-card';card.append(el('h3',name.value));
    const keys=terms(name.value);const originalName=name.value,originalUnit=unit.value;
    const matches=suppliers.filter(s=>areaMatch(s.area,location)&&(
      s.keywords.split(',').some(k=>{const n=normalizeText(k);return n&&keys.some(t=>t.includes(n));})||
      products.some(o=>o.supplierId===s.id&&terms(o.name).some(t=>keys.includes(t)))));
    card.dataset.matched=String(matches.length>0);card.dataset.sponsored=String(matches.some(s=>s.sponsored));card.dataset.available='false';
    for(const s of matches){
      const p=el('p',s.name+' · '+s.area+' ');p.className='source-supplier';if(s.sponsored){const tag=el('span','Sponsored');tag.className='sponsor-tag';p.append(tag);}
      if(/^https:\/\//i.test(s.website))p.append(link('Visit supplier',s.website));card.append(p);
      for(const offer of products.filter(o=>o.supplierId===s.id&&o.currency===q.currency&&exactProduct(name.value,o.name)).sort((a,b)=>Number(b.available)-Number(a.available)||a.price-b.price)){
        const p=el('div');p.className='source-offer';const info=el('div');info.append(el('strong',offer.name),el('small',(offer.available?'Recorded available':'Recorded unavailable')+' · checked '+offer.checkedOn));const price=el('strong',offer.price+' '+offer.currency+'/'+offer.unit);price.className='offer-price';p.append(info,price);if(offer.available)card.dataset.available='true';
        if(/^https:\/\//i.test(offer.url))p.append(link('Product',offer.url));
        if(offer.available&&unitKey(unit.value)===unitKey(offer.unit)){
          const b=el('button','Apply catalog price');b.type='button';b.className='action-split apply-price';b.prepend(el('span','↳'));
          b.onclick=()=>{if(!row.isConnected||name.value!==originalName||unit.value!==originalUnit||kind.value!=='material'){alert('Item changed. Refresh supplier results first.');return;}if(!confirm('Confirm this offer matches the entire item specification and unit. Apply recorded price?'))return;const previous=Number(cost.value);cost.value=offer.price;row.title='Catalog: '+s.name+' · '+offer.name+' · checked '+offer.checkedOn;filterItems();for(const other of card.querySelectorAll('.apply-price')){other.classList.remove('applied');other.textContent='Apply catalog price';}b.textContent='✓ Price applied';b.classList.add('applied');const delta=el('small','Unit price change: '+money(offer.price-previous,q));p.querySelector('.price-change')?.remove();delta.className='price-change';p.append(delta);$('status').textContent='Catalog price applied. Recalculate quote.';};p.append(b);
        }else p.append(el('span',' · Review availability or unit conversion before pricing.'));
        card.append(p);
      }
    }
    if(!matches.length)card.append(el('p','No matching registered supplier in this area.'));
    const query=encodeURIComponent(name.value+' supplier '+location);card.append(link('Search web','https://www.google.com/search?q='+query),el('span',' · '),link('Search maps','https://www.google.com/maps/search/?api=1&query='+query));out.append(card);
  }
  filterSources();
}catch(e){$('matches').textContent=e.message;}};
function filterSources(){const query=normalizeText($('sourceSearch').value),mode=$('sourceFilter').value;let visible=0;const cards=[...$('matches').querySelectorAll('.source-card')];for(const card of cards){const match=mode==='unmatched'?card.dataset.matched==='false':!mode||card.dataset[mode]==='true';card.hidden=!match||!normalizeText(card.textContent).includes(query);if(!card.hidden)visible++;}$('sourceCount').textContent=visible+' / '+cards.length+' materials';}
for(const id of ['sourceSearch','sourceFilter'])$(id).addEventListener('input',filterSources);
$('budgetOptions').onclick=async e=>{
 const button=e.currentTarget,out=$('budgetAlternatives');button.disabled=true;out.textContent='Comparing recorded catalog prices…';
 try{
  const q=data(),baseline=await api('/api/calculate',q),[suppliers,products]=await Promise.all([api('/api/suppliers'),api('/api/products')]);
  const area=$('location').value.trim()+' '+q.country,eligible=new Set(suppliers.filter(s=>areaMatch(s.area,area)).map(s=>s.id));
  const candidates=q.lines.flatMap((l,i)=>{if(!l.material)return [];const offer=products.filter(p=>eligible.has(p.supplierId)&&p.available&&p.currency===q.currency&&unitKey(p.unit)===unitKey(l.unit)&&exactProduct(l.name,p.name)&&p.price<l.unitCost).sort((a,b)=>a.price-b.price)[0];return offer?[{i,l,offer}]:[];});
  out.replaceChildren();if(!candidates.length){out.textContent='No lower-priced compatible recorded offers found. Review optional scope and obtain supplier quotations.';return;}
  const revised={...q,lines:q.lines.map((l,i)=>{const candidate=candidates.find(c=>c.i===i);return candidate?{...l,unitCost:candidate.offer.price}:l;})};
  const total=await api('/api/calculate',revised);out.append(el('h3','Potential savings: '+money(baseline.total-total.total,q)),el('p','Scenario total: '+money(total.total,q)+' · Verify every specification before applying prices.'));
  for(const {l,offer} of candidates){const p=el('p',l.name+' · '+money(l.unitCost,q)+' → '+money(offer.price,q)+' / '+offer.unit+' · '+suppliers.find(s=>s.id===offer.supplierId)?.name);out.append(p);}
  out.append(el('p','Use Find sources to review and apply individual offers. No items or labour requirements were removed.'));
 }catch(err){out.textContent=err.message;}finally{button.disabled=false;}
};
function renderBudget(total,budget,q){const panel=$('budgetMeter');panel.replaceChildren();panel.hidden=!(budget>0);if(panel.hidden)return;const head=el('div');head.className='budget-caption';head.append(el('strong',money(total,q)),el('span','Budget '+money(budget,q)));const meter=el('progress');meter.max=Math.max(budget,total,1);meter.value=total;meter.className=total>budget?'over-budget':'';meter.setAttribute('aria-label','Estimated cost compared with budget');const note=el('small',Math.round(total/budget*100)+'% of budget · '+(total>budget?'Review optional scope and compare suppliers before submitting.':'Within the stated budget.'));panel.append(head,meter,note);}
function addCrew(n={}){const row=el('div');row.className='tax';const trade=input(n.trade||'');trade.placeholder='Trade (e.g. Electrician)';trade.setAttribute('aria-label','Trade');const count=input(n.workers||1,'number');count.min=1;count.setAttribute('aria-label','Workers');const days=input(n.days||1,'number');days.min=1;days.setAttribute('aria-label','Working days');const task=input(n.taskId||'');task.placeholder='Task ID (optional)';task.setAttribute('aria-label','Task identifier');const deps=input(n.dependsOn?.join(', ')??'');deps.placeholder='Predecessor IDs';deps.setAttribute('aria-label','Predecessor task identifiers');const parallel=input('','checkbox');parallel.checked=Array.isArray(n.dependsOn);const label=el('label','Use explicit dependencies');label.prepend(parallel);row.classList.add('dependency-row');row.append(trade,count,days,task,deps,label,removeButton(row));$('crew').append(row);}
$('addCrew').onclick=()=>{addCrew();clearSchedule();};
function project(){return {customer:field('client').value,email:$('email').value,location:$('location').value,quote:data(),workforce:[...$('crew').children].map(r=>{const [t,w,d,id,deps,explicit]=r.querySelectorAll('input');return {trade:t.value,workers:Number(w.value),days:Number(d.value),taskId:id.value.trim()||null,dependsOn:explicit.checked?deps.value.split(',').map(x=>x.trim()).filter(Boolean):null};}),budget:Number($('budget').value)||null,maxWorkers:Number($('maxWorkers').value),earliest:$('earliest').value,deadline:$('deadline').value||null};}
let previewVersion=0;
function clearSchedule(){previewVersion++;$('scheduleActions').replaceChildren();$('schedule').textContent='Schedule inputs changed. Check availability again.';}
$('crew').addEventListener('input',clearSchedule);
for(const id of ['maxWorkers','earliest','deadline'])$(id).addEventListener('input',clearSchedule);
async function previewSchedule(){
 const version=++previewVersion,button=$('preview'),actions=$('scheduleActions');actions.replaceChildren();button.disabled=true;$('schedule').textContent='Checking company availability…';
 try{const r=await api('/api/preview',project());if(version!==previewVersion)return;
  const q=data();$('schedule').replaceChildren();
  const result=el('div');result.className='schedule-result';result.append(el('strong',r.feasible?'Provisional schedule':'Requested deadline unavailable'));
  if(r.feasible){result.append(el('p',r.start+' → '+r.end),el('p','Registered crew cost: '+money(r.labourCost,q)),el('small','Company approval required. No workers are reserved yet.'));
    const b=el('button','Apply registered crew cost');b.type='button';b.className='action-split';b.onclick=()=>{if(version!==previewVersion)return;const existing=[...lines.rows].filter(row=>row.querySelector('select').value==='labour');existing.forEach(row=>row.remove());addLine({name:'Registered workforce (provisional)',unit:'crew total',quantity:1,unitCost:r.labourCost,material:false,labour:true});filterItems();b.textContent='✓ Crew cost applied';b.disabled=true;$('status').textContent='Registered crew cost applied. Recalculate after schedule changes.';};actions.append(b);
  }else{result.append(el('p',r.message));if(r.alternative){result.append(el('strong','Alternative: '+r.alternative.start+' → '+r.alternative.end),el('p','Registered crew cost: '+money(r.alternative.labourCost,q)));const b=el('button','Accept alternative deadline');b.type='button';b.className='action-split';b.onclick=()=>{if(version!==previewVersion)return;$('deadline').value=r.alternative.end;previewSchedule();};actions.append(b);}}
  $('schedule').append(result);
 }catch(e){if(version===previewVersion)$('schedule').textContent=e.message;}finally{button.disabled=false;}
}
$('preview').onclick=previewSchedule;
$('track').onclick=async()=>{try{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test($('trackId').value.trim())||!/^[0-9a-f]{64}$/i.test($('trackToken').value.trim()))throw Error('Enter the 36-character request ID and 64-character access code.');const r=await api('/api/track',{id:$('trackId').value.trim(),token:$('trackToken').value.trim().toUpperCase()});$('tracking').replaceChildren(el('p',r.start?`${r.start} to ${r.end}`:'No confirmed schedule yet.'));renderTotals($('tracking'),r.totals,r.quote);const h=el('h3',r.status+' · '+(r.start?`${r.start} to ${r.end}`:'No confirmed schedule'));h.className='tracking-status';$('tracking').prepend(h);}catch(e){$('tracking').textContent=e.message;}};
// Print uses the current server-calculated totals, not stale browser values.
document.querySelector('#print').onclick=async()=>{try{const result=await calculate();if(!result)return;const {q,t}=result;const p=document.querySelector('#printout');p.replaceChildren(el('h1',q.company),el('h2','Quotation'),el('p',q.client+' | '+q.country),el('p',q.description));const table=el('table');const header=el('tr');for(const name of ['Item','Unit','Quantity','Unit cost'])header.append(el('th',name));table.append(header);for(const item of q.lines){const row=el('tr');for(const value of [item.name,item.unit,item.quantity,money(item.unitCost,q)])row.append(el('td',value));table.append(row);}p.append(table);const total=el('div');renderTotals(total,t,q);p.append(total);window.print();}catch(err){error(err);}};
addLine();addCrew();$('earliest').value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
(async()=>{try{const s=await api('/api/company');for(const [key,val] of Object.entries({company:s.name,country:s.country,currency:s.currency,language:s.language,decimals:s.decimals,waste:s.waste,overhead:s.overhead,contingency:s.contingency,profit:s.profit})){field(key).value=val;if(['company','country','currency','decimals'].includes(key))field(key).readOnly=true;} (s.taxes||[]).forEach(addTax);if(!s.country)status.textContent='Company setup required. Open Company dashboard.';}catch(e){error(e);}})();
