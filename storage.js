// All contacts stay in this browser. Only the public starter set ships with the site.
const workspaceKey = 'buyerdesk.workspace.v1'
const columns = 'company contact country region city product category kind email phone website source notes stage'.split(' ')
const ensure = (ok, message) => { if (!ok) throw Error(message) }
const timestamp = () => new Date().toISOString()
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const mailPattern = /[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}/i
const emailValid = s => s.length<=254 && s.split('@')[0].length<=64 && s.match(mailPattern)?.[0]===s
function guess(r) {
 if(r.category==='Individual') return 'Individual'
 if(r.company||r.category||r.website) return 'Business'
 return r.contact?'Individual':'Unknown'
}
function clean(src) {
 const r = Object.fromEntries(columns.map(k=>[k,String(src[k]??'').trim()]))
 ensure(columns.every(k=>r[k].length<=3000),'Please shorten long fields to 3,000 characters.')
 ensure(r.company||r.contact,'Enter a company or contact.')
 ensure(r.country&&r.product,'Enter a country and product.')
 r.email=r.email.toLowerCase()
 r.domain=''
 if(r.website){
  if(!r.website.includes('://'))r.website='https://'+r.website
  let u
  try{u=new URL(r.website)}catch{throw Error('Check the website address.')}
  ensure(['https:','http:'].includes(u.protocol)&&u.hostname.includes('.')&&!u.username&&!u.password&&!/[\s\\]/.test(r.website),'Enter a public website address.')
  r.domain=u.hostname.replace(/^www\./,'').replace(/\.$/,'')
  r.website=u.href
 }
 if(!['Business','Individual','Unknown'].includes(r.kind))r.kind=guess(r)
 if(!['Review','Approved','Do not contact'].includes(r.stage))r.stage='Review'
 if(r.stage==='Approved')ensure(r.kind==='Business'&&emailValid(r.email),'Approve only a business with a correctly formatted email.')
 r.source||='Manual'
 return r
}
function matches(a,b){
 return a.id===b.id || (a.email&&a.email===b.email) || (a.domain&&a.domain===b.domain) ||
  (a.company&&a.company.toLowerCase()===b.company.toLowerCase()&&a.country.toLowerCase()===b.country.toLowerCase())
}
function statusOf(db,r){
 if(r.stage==='Do not contact'||db.blocked.some(x=>matches(r,x)))return 'Suppressed'
 if(db.history.some(h=>['Sent externally','Sent','Sending','Check Gmail'].includes(h.action)&&matches(r,h)))return 'Contacted'
 if(!r.email)return 'No email'
 if(!emailValid(r.email))return 'Invalid email'
 return r.stage==='Approved'&&r.kind==='Business'?'Ready':'Review'
}
function saveRow(db,src){
 const old=src.id&&db.rows.find(x=>x.id===src.id)
 ensure(!src.id||old,'This record is no longer available.')
 const r={...clean(src),id:old?.id||uid(),added:old?.added||timestamp()}
 if(old?.stage==='Do not contact')ensure(r.stage===old.stage,'Suppressed records cannot be reactivated.')
 const conflict=db.rows.find(x=>x!==old&&matches(r,x))
 if(conflict)throw Error('Already saved as '+(conflict.company||conflict.contact))
 if(old)Object.assign(old,r)
 else db.rows.unshift(r)
 if(r.stage==='Do not contact')db.blocked.push({...r})
 return r
}
function parseCSV(text){
 const lines=[],s=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 let row=[],quoted=false,cell=''
 for(let i=0;i<=s.length;i++){
  const c=s[i]??'\n'
  if(c==='"'){
   if(quoted&&s[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(c===','||c==='\n')){
   row.push(cell);cell=''
   if(c==='\n'){if(row.some(x=>x.trim()))lines.push(row);row=[]}
  }else cell+=c
 }
 ensure(!quoted,'Unclosed quote in the CSV file.')
 return lines
}
function importRows(db,csv){
 const rows=parseCSV(csv)
 const header=(rows.shift()||[]).map(s=>s.trim().toLowerCase().replace('company name','company').replace('contact name','contact'))
 ensure(header.includes('country')&&header.includes('product')&&(header.includes('company')||header.includes('contact')),'Include company or contact, country and product. See the CSV template.')
 ensure(rows.length<=2000,'Import at most 2,000 rows at once.')
 let added=0;const issues=[]
 rows.forEach((line,i)=>{
  try{
   ensure(line.length<=header.length,'Extra columns. Check quotation marks.')
   const row=Object.fromEntries(header.map((k,n)=>[k,(line[n]||'').replace(/^'(?=[=+@\-\t\r])/,'')]))
   row.id=''
   if(row.stage!=='Do not contact')row.stage='Review'
   saveRow(db,row);added++
  }catch(err){issues.push('Row '+(i+2)+' • '+err.message)}
 })
 return {added,issues}
}
function persist(db){
 try{localStorage.setItem(workspaceKey,JSON.stringify(db))}
 catch{throw Error('Storage unavailable or full. Download a backup and check browser storage settings.')}
}
function readDB(){
 const record=localStorage.getItem(workspaceKey)
 if(record!==null)return JSON.parse(record)
 const db={rows:[],history:[],blocked:[]}
 importRows(db,starterCSV)
 db.rows.reverse()
 persist(db)
 return db
}
function restoreDB(raw){
 const db=JSON.parse(raw)
 ensure(db&&['rows','history','blocked'].every(k=>Array.isArray(db[k])),'Choose a BuyerDesk workspace backup.')
 const identity=r=>{
  ensure(/^[a-f0-9]{32}$/.test(r.id),'Invalid backup record ID.')
  return {id:r.id,added:r.added||timestamp()}
 }
 const result={rows:[],blocked:[],history:[]}
 for(const r of db.rows){
  const row={...clean(r),...identity(r)}
  ensure(!result.rows.some(x=>matches(x,row)),'Duplicate record in backup.')
  result.rows.push(row)
 }
 result.blocked=db.blocked.map(r=>({...clean(r),...identity(r)}))
 result.history=db.history.map(h=>{
  ensure(['Sent externally','Draft exported','Sent','Sending','Check Gmail','Rejected'].includes(h.action),'Unknown history item.')
  const r=clean({...h,product:'Archived',stage:'Review'})
  return {...r,...identity(h),...Object.fromEntries(['time','action','subject','attachment','body'].map(k=>[k,String(h[k]||'')]))}
 })
 return result
}
function exportMessage(q){
 ensure(q.pdf.startsWith('JVBERi0')||atob(q.pdf.slice(0,8)).startsWith('%PDF-'),'Choose a valid PDF.')
 ensure(/\.pdf$/i.test(q.filename)&&q.pdf.length<=6666668,'Choose a PDF up to 5 MB.')
 const encode=s=>btoa(encodeURIComponent(s).replace(/%([A-F0-9]{2})/g,(_,hex)=>String.fromCharCode(parseInt(hex,16))))
 const fold=s=>s.match(/.{1,76}/g).join('\r\n')
 const boundary='buyerdesk-'+uid()
 const filename=q.filename.replace(/[^a-z0-9_. -]/gi,'_').slice(0,160)
 const subject=Array.from(q.subject).reduce((chunks,ch,i)=>{
  if(i%10===0)chunks.push('')
  chunks[chunks.length-1]+=ch;return chunks
 },[]).map(chunk=>'=?UTF-8?B?'+encode(chunk)+'?=').join('\r\n ')
 return btoa(['X-Unsent: 1','To: '+q.email,'Subject: '+subject,'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,
  'Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',fold(encode(q.body)),
  '--'+boundary,'Content-Type: application/pdf','Content-Disposition: attachment; filename="'+filename+'"',
  'Content-Transfer-Encoding: base64','',fold(q.pdf),'--'+boundary+'--',''].join('\r\n'))
}
async function api(op,q={}){
 if(op==='extract')return {email:q.text.match(mailPattern)?.[0]||'',phone:q.text.match(/\+?\d[\d ().-]{7,22}\d/)?.[0]||''}
 if(op==='classify')return {kind:guess(q)}
 const db=readDB()
 if(op==='list')return {rows:db.rows.map(r=>({...r,status:statusOf(db,r)})),history:db.history}
 let result={}
 if(op==='import')result=importRows(db,q.csv)
 else if(op==='save')result=saveRow(db,q.row)
 else {
  const r=db.rows.find(x=>x.id===q.id)
  ensure(r,'Record missing. Refresh the page.')
  if(op==='delete')db.rows=db.rows.filter(x=>x.id!==r.id)
  else{
   ensure(['draft','log'].includes(op)&&r.email===q.email,'Review this contact again.')
   const status=statusOf(db,r)
   ensure(status==='Ready'||(op==='draft'&&status==='Review'),'Check the email and approval status first.')
   if(op==='draft'){
    ensure(q.subject.trim()&&q.body.trim(),'Enter a subject and message.')
    result.file=exportMessage(q)
   }
   db.history.unshift({...r,action:op==='draft'?'Draft exported':'Sent externally',time:timestamp(),subject:q.subject,attachment:q.filename||'',body:q.body||''})
  }
 }
 persist(db)
 return result
}
window.addEventListener('storage',e=>{if(e.key===workspaceKey)refresh()})

