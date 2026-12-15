const $=id=>document.getElementById(id), esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const paths={
 Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Discover:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 8l-3 5-5 3 3-5z',
 Buyers:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 3a4 4 0 0 1 0 8 M17 14q5 1 5 7',
 Outreach:'M3 4h18v16H3z M3 5l9 8 9-8',
 History:'M3 12a9 9 0 1 0 3-6L3 9m0-5v5h5 M12 7v6l4 2',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2q-9 10 0 20 9-10 0-20',
 edit:'M4 16L17 3l4 4-13 13-5 1z M14 6l4 4',
 upload:'M12 16V3M7 8l5-5 5 5 M4 15v6h16v-6',
 download:'M12 3v13m-5-5 5 5 5-5 M4 15v6h16v-6',
 check:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6z M8 12l3 3 5-6',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 file:'M5 2h10l4 4v16H5z M9 11h6M9 15h6M14 2v5h5', close:'M6 6l12 12M6 18L18 6'
}
const icon=(k,n=18)=>`<svg class="icon" viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const flags={
 'United States':'<path stroke="#bd3846" stroke-width="16" d="M0 8h24"/><path stroke="white" stroke-width="1.4" d="M0 3h24M0 6.3h24M0 9.6h24M0 13h24"/><path fill="#345493" d="M0 0h11v9H0z"/><path stroke="white" stroke-dasharray="1 2" d="M1 2h9M1 4.5h9M1 7h9"/>',
 Canada:'<path fill="#df3437" d="M0 0h6v16H0zM18 0h6v16h-6zM12 2l2 4 2-1-1 3 2 1-4 2v3h-2v-3L7 9l2-1-1-3 2 1z"/>',
 'United Kingdom':'<path fill="#274b86" d="M0 0h24v16H0z"/><path stroke="white" stroke-width="3" d="M0 0l24 16M0 16L24 0"/><path stroke="white" stroke-width="5" d="M0 8h24M12 0v16"/><path stroke="#ca3447" stroke-width="3" d="M0 8h24M12 0v16"/>',
 Australia:'<path fill="#244586" d="M0 0h24v16H0z"/><path stroke="white" d="M0 0l11 7M0 7L11 0M5 12h2M16 7h1M20 3h1M19 12h1M22 8h1"/><path stroke="#e84848" stroke-width="2" d="M0 3h11M5 0v7"/>'
}
const flag=c=>Object.hasOwn(flags,c)?`<span class="flag"><svg width="24" height="16">${flags[c]}</svg></span>`:icon('globe',16)
let data,page='Overview',filters={},offset=0,visible=[],timer,markets=[]
const pages={Overview:'Buyer overview',Discover:'Discover buyers',Buyers:'Buyer directory',Outreach:'Email outreach',History:'Outreach history'}
const colors=['green','blue','purple','gold']
const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
const tag=s=>`<span class="tag ${({'Ready':'green','Review':'gold','Contacted':'blue','Invalid email':'red','Suppressed':'red','Sent':'green','Rejected':'red','Check Gmail':'gold'})[s]||''}">${esc(s)}</span>`
const buyer=id=>data.rows.find(r=>r.id===id)
const nameOf=r=>r.company||r.contact
const dt=v=>new Date(v).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
function notify(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4500)}
function error(s){if($('modal').open)$('error').textContent=s;else notify(s)}
window.onunhandledrejection=e=>error(e.reason.message)
const closeModal=()=>$('modal').close()
function popup(title,content){
 $('modal').innerHTML=`<div class="line"><h2>${esc(title)}</h2><button class="flat" aria-label="Close" onclick="closeModal()">${icon('close')}</button></div><div id="error" class="danger" role="alert"></div>`+content
 $('modal').showModal();$('modal').scrollTop=0
}
const opts=(arr,v)=>arr.map(t=>`<option ${t===v?'selected':''}>${esc(t)}</option>`).join('')
const field=(key,label,v='',required=false,list=null)=>`<label>${label}${list?`<select name="${key}">${opts(list,v)}</select>`:`<input name="${key}" value="${esc(v)}" ${required?'required':''}>`}</label>`
const values=f=>Object.fromEntries(new FormData(f))
function go(p,f={}){page=p;filters=f;offset=0;render();window.scrollTo(0,0)}
async function refresh(){data=await api('list');render()}
function render(){
 $('nav').innerHTML=Object.keys(pages).map(k=>`<button class="${page===k?'active':''}" onclick="go('${k}')">${icon(k)}${k}</button>`).join('')
 $('crumb').textContent='Export workspace  /  '+page
 $('title').textContent=pages[page]
 if(page==='Discover')return discovery()
 if(page==='History')return historyPage()
 $('view').innerHTML=(page==='Overview'?overview():page==='Outreach'?`<section class="stack" style="margin-bottom:18px"><h2>Personalized introductions</h2><p>Review a business and approve its address before sending. Select the envelope to prepare one introduction with your product PDF. Export an email draft with a PDF, or open Gmail and attach the PDF yourself. Record a send only after you have sent the message.</p><div class="line"><span class="notice">Saved in this browser • No automatic sending</span><button onclick="settings()">Sender & backup</button></div></section>`:'')+directory()
 draw()
}
function overview(){
 const all=data.rows,n=all.length,emails=all.filter(r=>r.email&&r.status!=='Invalid email'&&r.status!=='Suppressed').length,ready=all.filter(r=>r.status==='Ready').length,sent=data.history.filter(h=>['Sent','Sent externally'].includes(h.action)).length
 markets=Array.from(new Set(all.map(r=>r.country))).map(c=>[c,all.filter(r=>r.country===c).length]).sort((a,b)=>b[1]-a[1])
 const both=all.filter(r=>r.phone&&r.email).length,email=all.filter(r=>r.email&&!r.phone).length,phone=all.filter(r=>!r.email&&r.phone).length
 const parts=[['Email & phone',both,'#078572'],['Email only',email,'#52b9ae'],['Phone only',phone,'#6189dc'],['Neither',n-both-email-phone,'#dce5ec']]
 let a=0;const fill=parts.map(([,count,color])=>color+' '+a+'% '+(a+=count*100/(n||1))+'%').join(',')
 const tiles=[['Buyers','Prospects',n,markets.length+' target markets',"go('Buyers')"],['Outreach','Email format OK',emails,'Mailbox unverified',"go('Buyers',{channel:'Email format OK'})"],['check','Ready to email',ready,all.filter(r=>r.status==='Review').length+' awaiting review',"go('Buyers',{status:'Ready'})"],['History','Emails sent',sent,'Recorded introductions',"go('History')"]]
 return `<div class="metrics">${tiles.map(([ico,label,val,note,action],i)=>`<button class="card" onclick="${action}"><div class="kv">${label}<span class="tile ${colors[i]}">${icon(ico,20)}</span></div><div class="metric">${val}</div><small>${note}</small></button>`).join('')}</div>
 <div class="pair"><section><div class="line"><h2>Prospects by country</h2><button class="link" onclick="go('Discover')">Explore markets ↗</button></div><div class="bars">${markets.slice(0,5).map(([c,num],i)=>`<button class="bar" onclick="go('Buyers',{country:markets[${i}][0]})"><span class="flex">${flag(c)}<span class="cut">${esc(c)}</span></span><span class="track"><i style="width:${100*num/markets[0][1]}%"></i></span><b>${num}</b></button>`).join('')||'No markets yet'}</div></section>
 <section><div class="line"><h2>Contact coverage</h2><small>Fields on file</small></div><div class="chart"><div class="ring" style="background:${n?'conic-gradient('+fill+')':'#eee'}"><div class="hole"><div><b>${Math.round(100*(both+email+phone)/(n||1))}%</b><small>With contact</small></div></div></div><div class="legend">${parts.map(([title,count,color])=>`<div class="key"><i style="background:${color}"></i>${title}<b>${count}</b></div>`).join('')}</div></div></section></div>`
}
function directory(){
 const home=page==='Overview'
 function select(k,title,arr){return `<select aria-label="${title}" onchange="filter('${k}',this.value)"><option value="">${title}</option>${opts(arr,filters[k])}</select>`}
 const unique=k=>Array.from(new Set(data.rows.map(r=>r[k]).filter(Boolean))).sort()
 return `<section class="table"><div class="line"><h2>${home?'Recent prospects':page==='Outreach'?'Select a recipient':'All prospects'}</h2>${home?`<button class="link" onclick="go('Buyers')">View all buyers →</button>`:`<button onclick="download()">${icon('download',16)} Export CSV</button>`}</div>
 ${home?'':`<div class="filters"><input type="search" aria-label="Search buyers" placeholder="Search company, city, product…" value="${esc(filters.text)}" oninput="filter('text',this.value)">${select('country','All countries',unique('country'))}${select('status','All statuses',['Ready','Review','No email','Invalid email','Suppressed','Contacted'])}${select('kind','All types',['Business','Individual','Unknown'])}${select('channel','All contacts',['Email format OK','Has phone','No phone'])}<button class="link" onclick="go(page)">Reset</button></div>`}
 <div id="records" class="scroll"></div><footer id="paging"></footer></section>`
}
function filter(k,v){filters[k]=v;offset=0;draw()}
function draw(){
 const home=page==='Overview',size=home?5:12
 visible=data.rows.filter(r=>Object.entries(filters).every(([k,v])=>!v||(k==='text'?Object.values(r).join(' ').toLowerCase().includes(v.toLowerCase()):k==='channel'?(v==='Has phone'?r.phone:v==='No phone'?!r.phone:r.email&&!['Invalid email','Suppressed'].includes(r.status)):r[k]===v)))
 if(offset>=visible.length)offset=0
 const rows=visible.slice(offset,offset+size)
 $('records').innerHTML=rows.length?`<table><thead><tr><th>Company / Contact</th><th>Market</th><th>Contact details</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td><button class="person" onclick="edit('${r.id}')"><span class="avatar ${colors[i%4]}">${esc(nameOf(r).split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())}</span><span><span class="cut">${esc(nameOf(r))}</span><small>${esc(r.category||r.kind)} • ${esc(r.product)}</small></span></button></td><td><div class="flex">${flag(r.country)}<div>${esc(r.country)}<small>${esc([r.city,r.region].filter(Boolean).join(', '))}</small></div></div></td>
 <td><span class="cut" title="${esc(r.email)}">${esc(r.email||'—')}</span><small>${esc(r.phone||'No phone')}</small></td><td>${tag(r.status)}</td><td><button class="flat" title="Review buyer" onclick="edit('${r.id}')">${icon('edit',16)}</button><button class="flat" title="Prepare email" onclick="compose('${r.id}')" ${['Ready','Review'].includes(r.status)?'':'disabled'}>${icon('Outreach',17)}</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No matches. Adjust filters or add a prospect.</div>'
 $('paging').innerHTML=`<small>${rows.length?offset+1+'–'+(offset+rows.length):0} of ${visible.length} prospects</small><div class="actions"><button onclick="offset-=${size};draw()" ${offset?'':'disabled'}>Previous</button><button onclick="offset+=${size};draw()" ${offset+size>=visible.length?'disabled':''}>Next</button></div>`
}
function download(){
 const keys='company contact country region city product category kind email phone website source notes stage status added'.split(' ')
 const safe=x=>'"'+(/^[=+@\-\t\r]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"'
 saveFile(new Blob(['\ufeff'+[keys.join(','),...visible.map(r=>keys.map(k=>safe(r[k])).join(','))].join('\r\n')],{type:'text/csv'}),'buyers.csv')
}
function saveFile(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

function edit(id='',initial={}){
 const r=buyer(id)||{country:'United States',product:'Singing bowls',...initial}
 popup(id?'Review prospect':'Add prospect',`
 <form id="editor" class="form">
 <div class="full hint">${id?tag(r.status)+' &nbsp; ':''}${r.website?external(r.website,'Check original listing')+' · ':''}Confirm product fit and the buyer’s role before approval. A public address does not establish buying interest.</div>
 ${field('company','Company',r.company)}${field('contact','Contact person',r.contact)}
 ${field('product','Product *',r.product,true)}${field('category','Buyer category',r.category,false,['','Retailer','Showroom','Importer','Wholesaler','Distributor','Wellness store','Individual','Other'])}
 ${field('country','Country *',r.country,true)}${field('region','State or province',r.region)}${field('city','City',r.city)}${field('source','Source',r.source)}
 ${field('email','Business email',r.email)}${field('phone','Phone',r.phone)}
 <div class="full">${field('website','Website or source URL',r.website)}</div>
 <details class="full"><summary>Extract from copied listing</summary><textarea id="paste" rows="3" placeholder="Paste public contact text here"></textarea><button type="button" id="extract">Fill email and phone</button></details>
 ${field('kind','Classification',r.kind||'Unknown',false,['Business','Individual','Unknown'])}
 ${field('stage','Outreach decision',r.stage,false,['Review','Approved','Do not contact'])}
 <div class="full"><button type="button" id="suggest">Classify with local rules</button><small>Check the suggested type before saving.</small></div>
 <label class="full">Research notes<textarea name="notes" rows="3">${esc(r.notes)}</textarea></label>
 <small class="full">A missing or malformed address stays out of outreach. “Do not contact” permanently blocks this prospect and matching records.</small>
 <footer>${id?`<button type="button" class="danger" onclick="removeRow('${id}')">Remove</button>`:'<span></span>'}<button class="primary">Save prospect</button></footer></form>`)
 const f=$('editor')
 $('extract').onclick=async()=>{const info=await api('extract',{text:$('paste').value});for(let k in info)if(info[k])f.elements[k].value=info[k];$('error').textContent=info.email||info.phone?'':'No contact details detected.'}
 $('suggest').onclick=async()=>{f.elements.kind.value=(await api('classify',values(f))).kind}
 f.onsubmit=async e=>{
  e.preventDefault();const row=values(f)
  if(row.stage==='Do not contact'&&r.stage!=='Do not contact'&&!confirm('Permanently suppress this contact and matching records?'))return
  await api('save',{row:{...row,id}});closeModal();await refresh();notify('Prospect saved')
 }
}
async function removeRow(id){
 if(!confirm('Remove this prospect from the directory? History and suppressions will stay on file.'))return
 await api('delete',{id});closeModal();await refresh();notify('Prospect removed')
}
function importer(){
 popup('Import prospects',`<div class="stack mt"><p>Use a UTF-8 CSV file with product, country and either company or contact. Save Excel sheets as CSV first. New records start in review unless suppressed.</p><a download href="./template.csv">Download CSV template ↓</a><input type="file" accept=".csv" id="csv"><small>Up to 2,000 rows. Duplicate websites, emails or companies in the same country are skipped.</small><button class="primary" id="process">Import records</button><div id="result"></div></div>`)
 $('process').onclick=async()=>{
 const file=$('csv').files[0];if(!file)throw Error('Select a CSV file first.')
 const out=await api('import',{csv:await file.text()});await refresh()
 $('error').textContent='';$('result').innerHTML=`<div class="notice">${out.added} added · ${out.issues.length} skipped</div><pre>${esc(out.issues.join('\n'))}</pre>`
 }
}
let research={product:'Singing bowls',country:'United States',region:'Texas',city:'Houston',category:'Retailer',role:'Buyer'}
function discovery(){
 $('view').innerHTML=`<div class="stack"><section><h2>Define a market</h2><p>Start with one product. Narrow the country to a state and city, then try related categories and purchasing roles.</p>
 <form id="finder" class="form">${field('product','Product',research.product,true)}${field('category','Buyer category',research.category,false,['Retailer','Importer','Wholesaler','Showroom','Wellness store','Distributor'])}${field('country','Country',research.country,true)}${field('region','State or province',research.region)}${field('city','City',research.city)}${field('role','Decision maker',research.role)}
 <div class="notice full" id="query"></div><footer><button type="button" onclick="edit('',research)">+ Record a finding</button><button class="primary">Search Google ${icon('Discover')}</button></footer></form></section>
 <section><h2>Manual research</h2><p>Open a targeted search, check the product range and copy the public listing into “Record a finding” to extract contact details.</p><div class="actions" id="links"></div></section>
 <div id="hits" class="stack"></div></div>`
 const f=$('finder')
 f.oninput=()=>{
  research=values(f);const {product,country,region,city,category,role}=research
  const query=[product,category,city,region,country].filter(Boolean).join(' '),q=encodeURIComponent(query),people=encodeURIComponent([role,product,country,region,city].join(' '))
  $('query').textContent=query
  $('links').innerHTML=[['Google','https://www.google.com/search?q='+q],['Maps','https://www.google.com/maps/search/?api=1&query='+q],['LinkedIn people','https://www.linkedin.com/search/results/people/?keywords='+people],['Facebook','https://www.facebook.com/search/pages/?q='+q],['ImportYeti','https://www.importyeti.com/'],['Trade shows','https://www.google.com/search?q='+encodeURIComponent(product+' '+country+' trade show exhibitor directory')],['Business directories','https://www.google.com/search?q='+q+'+business+directory']].map(([k,url])=>external(url,k).replace('<a ','<a class="btn" ')).join('')
  $('hits').innerHTML=''
 }
 f.oninput()
 f.onsubmit=e=>{
  e.preventDefault()
  window.open('https://www.google.com/search?q='+encodeURIComponent($('query').textContent+' contact email phone'),'_blank','noopener,noreferrer')
 }
}
function compose(id){
 const r=buyer(id),ready=r.status==='Ready'
 popup('Prepare introduction',`<form class="form" id="compose"><div class="notice full">${esc(nameOf(r))} · ${esc(r.email)}<br>${!ready?'Draft only. Check the address and approve this business first.':'Export an EML with your PDF or open Gmail and attach the PDF there.'}</div>
 <div class="full">${field('subject','Subject',r.product+' from India for '+nameOf(r),true)}</div>
 <label class="full">Message<textarea name="body" rows="10" required>${esc('Hello '+(r.contact||r.company+' team')+',\n\nI’m '+(localStorage.signature||'[your name and company]')+'. We supply '+r.product.toLowerCase()+' from India. Does your team in '+(r.city||r.country)+' consider new suppliers for this category?\n\nI’ve attached a short product presentation. If relevant, I can share pricing, order quantities and lead times. Who would be the right person to speak with?\n\nIf you prefer no further contact, please let me know.\n\nBest regards,\n'+(localStorage.signature||'[your name and company]'))}</textarea></label>
 <label class="full">Product presentation · PDF up to 5 MB<input type="file" id="pdf" accept="application/pdf" required></label>
 <small class="full">Review your identity, product details and recipient. Drafts are saved as .eml files and do not count as sent.</small>
 <footer><button type="button" onclick="edit('${id}')">Review buyer</button><div class="actions"><button value="draft">Export draft</button><button type="button" id="gmail" class="primary" ${ready?'':'disabled'}>Open Gmail ↗</button></div></footer>
 ${ready?'<button class="link full" type="button" id="log">Already emailed elsewhere? Record it</button>':''}</form>`)
 const f=$('compose')
 if(ready)$('gmail').onclick=()=>{
  const {subject,body}=values(f)
  ensure(subject.trim()&&body.trim()&&!body.includes('[your name and company]'),'Add your sender details and complete the message first.')
  const params=new URLSearchParams({view:'cm',fs:'1',to:r.email,su:subject,body})
  window.open('https://mail.google.com/mail/?'+params,'_blank','noopener,noreferrer')
  $('error').textContent='Attach the PDF manually in Gmail. Record the email here after sending.'
 }
 if(ready)$('log').onclick=async()=>{
  if(!confirm('Confirm an introduction has already been sent to '+r.email+'? This blocks repeat outreach.'))return
  await api('log',{id,email:r.email,subject:f.elements.subject.value});closeModal();await refresh();notify('External email logged')
 }
 f.onsubmit=async e=>{
  e.preventDefault();const op="draft",file=$('pdf').files[0],form=values(f)
  if(file.size>5000000)throw Error('PDF exceeds 5 MB.')
  if(form.body.includes('[your name and company]'))throw Error('Replace the sender placeholders in both the introduction and signature.')
  const pdf=await new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(reader.result.split(',')[1]);reader.onerror=rej;reader.readAsDataURL(file)})
  e.submitter.disabled=true
  try{
   const out=await api(op,{...form,id,email:r.email,filename:file.name,pdf})
   if(out.file)saveFile(new Blob([Uint8Array.from(atob(out.file),c=>c.charCodeAt(0))],{type:'message/rfc822'}),'introduction.eml')
   closeModal();notify('Draft exported')
  }finally{e.submitter.disabled=false;await refresh()}
 }
}
function historyPage(){
 $('view').innerHTML=`<div class="stack"><div class="notice">Draft exports and external sends are recorded separately. Only emails you mark as sent count toward the total.</div>${data.history.map(h=>`<details><summary>${tag(h.action)} &nbsp; ${esc(h.company||h.contact)} · ${esc(h.email)} &nbsp; ${dt(h.time)}</summary><h3 class="mt">${esc(h.subject)}</h3><small>${esc(h.attachment)}</small><pre>${esc(h.body)}</pre></details>`).join('')||'<section class="empty">No outreach yet. Prepare an introduction from the buyer directory.</section>'}</div>`
}
$('setup').insertAdjacentHTML('afterbegin',icon('settings'))
$('summary').insertAdjacentHTML('afterbegin',icon('file'))
$('import').insertAdjacentHTML('afterbegin',icon('upload',16))
refresh()
