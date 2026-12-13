/* Enselm local store: the encrypted space and its device key live in IndexedDB.
   Every write carries the revision it replaces, so one tab can never silently
   overwrite another tab's newer save. Loading performs no network I/O. */
(function(root){
  'use strict';
  const DB_NAME='enselm',STORE='space',LEGACY='private-first-vault-v1',CHANNEL='enselm-space';
  let opening=null,channel=null;
  const listeners=new Set();
  function db(){
    if(!root.indexedDB)return Promise.reject(Error('Browser storage is unavailable.'));
    return opening||=new Promise((resolve,reject)=>{
      const request=root.indexedDB.open(DB_NAME,1);
      request.onupgradeneeded=()=>request.result.createObjectStore(STORE);
      request.onsuccess=()=>{const handle=request.result;handle.onversionchange=()=>{handle.close();opening=null;};resolve(handle);};
      request.onerror=()=>{opening=null;reject(request.error||Error('Browser storage is unavailable.'));};
      request.onblocked=()=>{opening=null;reject(Error('Browser storage is blocked by another tab.'));};
    });
  }
  /* Runs fn inside one transaction and resolves with its result once the transaction commits. */
  async function transaction(mode,fn){
    const handle=await db();
    return new Promise((resolve,reject)=>{
      const tx=handle.transaction(STORE,mode),store=tx.objectStore(STORE);let result,failure=null;
      const fail=err=>{failure=err;try{tx.abort();}catch{}};
      tx.oncomplete=()=>resolve(result);
      tx.onabort=tx.onerror=()=>reject(failure||tx.error||Error('Browser storage write failed.'));
      try{fn(store,value=>result=value,fail);}catch(err){fail(err);}
    });
  }
  const get=key=>transaction('readonly',(store,done)=>{const r=store.get(key);r.onsuccess=()=>done(r.result);});
  function announce(){try{(channel||=new BroadcastChannel(CHANNEL)).postMessage('changed');}catch{}}
  function conflict(){const e=Error('Your space changed in another tab.');e.conflict=true;return e;}
  async function read(){
    let record=await get('vault');
    if(!record){
      // One-time move from the earlier localStorage vault (passphrase protected).
      let legacy=null;try{legacy=root.localStorage?.getItem(LEGACY);}catch{}
      if(legacy){
        const envelope=JSON.parse(legacy);record={rev:crypto.randomUUID(),envelope};
        await transaction('readwrite',(store,done)=>{const r=store.get('vault');r.onsuccess=()=>{if(r.result){record=r.result;return;}store.put(record,'vault');};});
        try{root.localStorage.removeItem(LEGACY);}catch{}
      }
    }
    return record?{rev:record.rev,envelope:record.envelope}:null;
  }
  async function write(envelope,expectedRev){
    const rev=crypto.randomUUID();
    await transaction('readwrite',(store,done,fail)=>{const r=store.get('vault');r.onsuccess=()=>{if((r.result?.rev??null)!==expectedRev){fail(conflict());return;}store.put({rev,envelope},'vault');done(rev);};});
    announce();return rev;
  }
  async function clear(){await transaction('readwrite',store=>{store.delete('vault');store.delete('deviceKey');});announce();}
  /* A non-extractable AES-GCM key: scripts can use it in this browser but can never read it out. */
  async function deviceKey(create){
    const existing=await get('deviceKey');if(existing||!create)return existing||null;
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    return transaction('readwrite',(store,done)=>{const r=store.get('deviceKey');r.onsuccess=()=>{if(r.result){done(r.result);return;}store.put(key,'deviceKey');done(key);};});
  }
  const dropDeviceKey=()=>transaction('readwrite',store=>{store.delete('deviceKey');});
  function subscribe(fn){listeners.add(fn);try{if(!channel){channel=new BroadcastChannel(CHANNEL);}channel.onmessage=()=>listeners.forEach(f=>f());}catch{}}
  root.EnselmStore={read,write,clear,deviceKey,dropDeviceKey,subscribe};
})(globalThis);
