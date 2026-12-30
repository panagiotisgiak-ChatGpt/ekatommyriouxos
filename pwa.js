'use strict';
(() => {
  const update=document.getElementById('pwa-update');
  const install=document.getElementById('pwa-install');
  const status=document.getElementById('pwa-status');
  const leave=document.getElementById('leave');
  const display=matchMedia('(display-mode: standalone)');
  const standalone=()=>display.matches||navigator.standalone===true;
  const fromSchool=()=>{
    if(new URLSearchParams(location.search).get('from')==='school')return true;
    try{let u=new URL(document.referrer);return u.origin==='https://panagiotisgiak-chatgpt.github.io'&&u.pathname.startsWith('/school-learning/');}catch{return false;}
  };
  let promptEvent=null, reg=null, refreshRequested=false, refreshing=false, installed=false;
  const show=msg=>{status.textContent=msg;};
  function displayState(){
    leave.hidden=standalone()||!fromSchool();
    install.disabled=standalone()||installed;
    install.textContent=install.disabled?'✓ Εγκατεστημένο':'↓ Εγκατάσταση';
  }
  displayState();
  display.addEventListener?.('change',displayState);
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;displayState();});
  window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;displayState();show('Η εφαρμογή εγκαταστάθηκε.');});
  install.addEventListener('click',async()=>{
    if(standalone())return;
    if(promptEvent){
      const p=promptEvent;promptEvent=null;
      try{await p.prompt();const choice=await p.userChoice;if(choice.outcome==='accepted'){installed=true;displayState();show('Η εγκατάσταση ζητήθηκε.');}else show('Η εγκατάσταση ακυρώθηκε. Μπορείς να δοκιμάσεις ξανά από το μενού του browser.');}
      catch{show('Άνοιξε τη σελίδα στον Chrome και επίλεξε Εγκατάσταση εφαρμογής από το μενού ⋮.');}
      return;
    }
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    show(ios?'Στο Safari: Κοινοποίηση → Προσθήκη στην οθόνη Αφετηρίας → Άνοιγμα ως εφαρμογή ιστού, αν εμφανίζεται.':'Άνοιξε τη σελίδα απευθείας στον Chrome (όχι μέσα σε άλλη εφαρμογή). Στο μενού ⋮ επίλεξε Εγκατάσταση εφαρμογής ή Προσθήκη στην αρχική οθόνη. Αν δεν εμφανίζεται, περίμενε λίγο και δοκίμασε ξανά.');
  });
  const register= 'serviceWorker' in navigator&&location.protocol!=='file:'
    ? navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{reg=r;return r;}).catch(()=>null)
    : Promise.resolve(null);
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(refreshRequested&&!refreshing){refreshing=true;location.reload();}
  });
  function waitInstallation(worker){
    return new Promise((resolve,reject)=>{
      if(!worker||['installed','activated'].includes(worker.state)){resolve();return;}
      if(worker.state==='redundant'){reject(new Error('worker redundant'));return;}
      const done=()=>{if(['installed','activated','redundant'].includes(worker.state)){worker.removeEventListener('statechange',done);clearTimeout(timeout);worker.state==='redundant'?reject(new Error('worker redundant')):resolve();}};
      const timeout=setTimeout(()=>{worker.removeEventListener('statechange',done);reject(new Error('timeout'));},20000);
      worker.addEventListener('statechange',done);done();
    });
  }
  update.addEventListener('click',async()=>{
    if(!navigator.onLine){show('Δεν υπάρχει σύνδεση στο διαδίκτυο. Μπορείς να παίξεις offline.');return;}
    update.disabled=true;show('Έλεγχος για ενημέρωση…');
    try{
      const r=reg||await register;
      if(!r){show('Η ενημέρωση απαιτεί τη δημοσιευμένη εφαρμογή μέσω HTTPS.');return;}
      await r.update();
      if(r.installing)await waitInstallation(r.installing);
      if(r.waiting){
        refreshRequested=true;show('Βρέθηκε νέα έκδοση. Εφαρμόζεται…');r.waiting.postMessage({type:'SKIP_WAITING'});
        setTimeout(()=>{if(!refreshing){refreshRequested=false;update.disabled=false;show('Η ενημέρωση δεν ολοκληρώθηκε. Κλείσε τυχόν άλλες καρτέλες και δοκίμασε ξανά.');}},15000);
      }else show('✓ Η εφαρμογή είναι ενημερωμένη.');
    }catch{show('Δεν ολοκληρώθηκε ο έλεγχος. Δοκίμασε ξανά όταν έχεις σύνδεση.');}
    finally{if(!refreshRequested)update.disabled=false;}
  });
})();

/* Share the stable standalone URL, even while offline. */
(() => {
  const button=document.getElementById('share-game');
  const dialog=document.getElementById('share-dialog');
  const field=document.getElementById('share-url');
  const share=document.getElementById('share-native');
  const copy=document.getElementById('share-copy');
  const close=document.getElementById('share-close');
  const status=document.getElementById('share-status');
  const url=field.value;
  share.hidden=typeof navigator.share!=='function';
  button.addEventListener('click',()=>{status.textContent='';dialog.showModal();close.focus();});
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>button.focus());
  share.addEventListener('click',async()=>{
    try{await navigator.share({title:'Ο Εκατομμυριούχος των Γνώσεων',url});status.textContent='';}
    catch(e){if(e.name!=='AbortError')status.textContent='Η κοινοποίηση δεν είναι διαθέσιμη. Αντίγραψε τον σύνδεσμο.';}
  });
  copy.addEventListener('click',async()=>{
    try{
      if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
      await navigator.clipboard.writeText(url);
      status.textContent='✓ Ο σύνδεσμος αντιγράφηκε.';
    }catch{
      field.focus();field.select();field.setSelectionRange(0,field.value.length);
      try{if(document.execCommand('copy')){status.textContent='✓ Ο σύνδεσμος αντιγράφηκε.';return;}}catch{}
      status.textContent='Ο σύνδεσμος επιλέχθηκε. Αντίγραψέ τον από το μενού.';
    }
  });
})();
