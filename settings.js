function settings(){
 popup('Workspace settings',`<div class="stack mt">${field('signature','Sender name and company',localStorage.signature||'')}<button id="saveSig">Save sender in this browser</button>
 <h3>Back up your workspace</h3><p>Records stay in this browser on this site. A different browser or deployment URL starts with its own copy. Clearing site data removes local changes.</p>
 <button class="primary" id="backup">Download full backup</button>
 <small>Includes leads, notes, history and suppressions. Keep the JSON file private. PDFs and your sender signature are not included.</small>
 <label>Restore a workspace<input id="restoreFile" type="file" accept=".json"></label>
 <button id="restore">Review backup</button>
 <div class="hint">Search links open external sites. Buyer classification uses local rules. Export an EML file to include your presentation or open Gmail and attach it manually.</div>
 ${external('https://youtu.be/_ixy46sPpmY','Watch the tutorial')}</div>`)
 $('saveSig').onclick=()=>{localStorage.signature=document.querySelector('[name=signature]').value.trim();closeModal();notify('Sender saved')}
 $('backup').onclick=()=>saveFile(new Blob([JSON.stringify(readDB(),null,2)],{type:'application/json'}),'BuyerDesk-'+timestamp().slice(0,10)+'.json')
 $('restore').onclick=async()=>{
  const f=$('restoreFile').files[0]
  ensure(f,'Select your backup first.')
  const db=restoreDB(await f.text())
  if(!confirm('Replace the current workspace with '+db.rows.length+' records, '+db.history.length+' history entries and '+db.blocked.length+' suppressions? Download your current backup first if needed.'))return
  persist(db);closeModal();await refresh();go('Overview');notify('Workspace restored')
 }
}

