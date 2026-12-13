/* ---------- On-device storage ----------
   All records and files live in this browser's IndexedDB on the user's phone or laptop.
   LDB offers the small part of the Supabase API the app uses, so the screens work unchanged. */
const LDB=(()=>{
 let dbp;
 const open=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('my-life-manager',1);
  r.onupgradeneeded=()=>{const d=r.result;const s=d.createObjectStore('rows',{keyPath:['t','id']});s.createIndex('t','t');d.createObjectStore('files',{keyPath:'path'});d.createObjectStore('kv')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=async(stores,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(stores,mode);let out;Promise.resolve(fn(t)).then(v=>out=v);t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
 const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 const all=t=>tx(['rows'],'readonly',x=>req(x.objectStore('rows').index('t').getAll(t))).then(a=>a.map(r=>r.row));
 const putRows=(t,rows)=>tx(['rows'],'readwrite',x=>{const s=x.objectStore('rows');rows.forEach(row=>s.put({t,id:row.id,row}))});
 const delRows=(t,ids)=>tx(['rows'],'readwrite',x=>{const s=x.objectStore('rows');ids.forEach(id=>s.delete([t,id]))});
 const kvGet=k=>tx(['kv'],'readonly',x=>req(x.objectStore('kv').get(k)));
 const kvSet=(k,v)=>tx(['kv'],'readwrite',x=>{x.objectStore('kv').put(v,k)});
 const cmp=(a,b)=>a==null?(b==null?0:1):b==null?-1:(typeof a==='number'&&typeof b==='number')?a-b:String(a)<String(b)?-1:String(a)>String(b)?1:0;
 const clone=o=>JSON.parse(JSON.stringify(o));

 class Q{constructor(t){this.t=t;this.op='select';this.fl=[];this.ord=[];this.lim=null;this.one=null;this.val=null;this.conf=null}
  select(){return this}eq(c,v){this.fl.push(r=>r[c]===v);return this}in(c,a){this.fl.push(r=>a.includes(r[c]));return this}
  gte(c,v){this.fl.push(r=>r[c]!=null&&cmp(r[c],v)>=0);return this}lte(c,v){this.fl.push(r=>r[c]!=null&&cmp(r[c],v)<=0);return this}
  not(c,op,v){if(op==='is'&&v===null)this.fl.push(r=>r[c]!=null);return this}
  order(c,o={}){this.ord.push([c,o.ascending!==false]);return this}limit(n){this.lim=n;return this}
  maybeSingle(){this.one='maybe';return this}single(){this.one='one';return this}
  insert(v){this.op='insert';this.val=v;return this}update(v){this.op='update';this.val=v;return this}
  upsert(v,o={}){this.op='upsert';this.val=v;this.conf=(o.onConflict||'id').split(',').map(s=>s.trim());return this}
  delete(){this.op='delete';return this}
  then(res,rej){return this.run().then(res,rej)}
  async run(){try{let data=await this.exec();if(this.one){if(this.one==='one'&&data.length!==1)return{data:null,error:{message:'No row found'}};data=data[0]||null}return{data,error:null}}catch(e){return{data:null,error:{message:String(e?.message||e)}}}}
  async exec(){const t=this.t,now=new Date().toISOString(),match=r=>this.fl.every(f=>f(r));
   if(this.op==='insert'){const rows=(Array.isArray(this.val)?this.val:[this.val]).map(r=>({id:crypto.randomUUID(),created_at:now,...clone(r)}));await putRows(t,rows);return rows}
   const rows=await all(t);
   if(this.op==='select'){let a=rows.filter(match);for(const[c,asc]of[...this.ord].reverse())a.sort((x,y)=>{const n=cmp(x[c],y[c]);return x[c]==null||y[c]==null?n:asc?n:-n});return this.lim!=null?a.slice(0,this.lim):a}
   if(this.op==='update'){const a=rows.filter(match).map(r=>({...r,...clone(this.val),updated_at:now}));await putRows(t,a);return a}
   if(this.op==='delete'){const a=rows.filter(match);await delRows(t,a.map(r=>r.id));return a}
   if(this.op==='upsert'){const out=[];for(const v of(Array.isArray(this.val)?this.val:[this.val])){const ex=rows.find(r=>this.conf.every(c=>r[c]===v[c]));out.push(ex?{...ex,...clone(v),updated_at:now}:{id:crypto.randomUUID(),created_at:now,...clone(v)})}await putRows(t,out);return out}}}

 const bucket=b=>({
  upload:async(path,file)=>{await tx(['files'],'readwrite',x=>{x.objectStore('files').put({path:b+'/'+path,blob:file,type:file.type,name:file.name})});return{data:{path},error:null}},
  remove:async paths=>{await tx(['files'],'readwrite',x=>{const s=x.objectStore('files');paths.forEach(p=>s.delete(b+'/'+p))});return{data:null,error:null}},
  list:async prefix=>{const keys=await tx(['files'],'readonly',x=>req(x.objectStore('files').getAllKeys()));const pre=b+'/'+prefix+'/';return{data:keys.filter(k=>k.startsWith(pre)).map(k=>({name:k.slice(pre.length)})),error:null}},
  createSignedUrl:async path=>{const f=await tx(['files'],'readonly',x=>req(x.objectStore('files').get(b+'/'+path)));if(!f)return{data:null,error:{message:'File not found on this device'}};return{data:{signedUrl:URL.createObjectURL(f.blob)},error:null}}});

 /* ----- backup / restore: one JSON file with every record and every file ----- */
 const b64of=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});
 const blobOf=(b64,type)=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type})};
 async function backup(){const d=await open();
  const rows=await tx(['rows'],'readonly',x=>req(x.objectStore('rows').getAll()));const files=await tx(['files'],'readonly',x=>req(x.objectStore('files').getAll()));
  const tables={};rows.filter(r=>r.t!=='user_pins').forEach(r=>(tables[r.t]=tables[r.t]||[]).push(r.row));
  const out={app:'my-life-manager',version:1,created:new Date().toISOString(),meta:await kvGet('user_meta')||{},tables,files:[]};
  for(const f of files)out.files.push({path:f.path,type:f.type,name:f.name,data:await b64of(f.blob)});
  await kvSet('last_backup',out.created);return new Blob([JSON.stringify(out)],{type:'application/json'})}
 async function restore(json){const o=typeof json==='string'?JSON.parse(json):json;if(o.app!=='my-life-manager'||!o.tables)throw'This is not a My Life Manager backup file';
  await tx(['rows','files'],'readwrite',async x=>{const s=x.objectStore('rows'),fs=x.objectStore('files');
   const keep=await req(s.index('t').getAll('user_pins'));s.clear();keep.forEach(k=>s.put(k));fs.clear();
   for(const[t,rows]of Object.entries(o.tables))if(t!=='user_pins')rows.forEach(row=>s.put({t,id:row.id,row:{...row,user_id:'local'}}));
   (o.files||[]).forEach(f=>fs.put({path:f.path,type:f.type,name:f.name,blob:blobOf(f.data,f.type)}))});
  await kvSet('user_meta',o.meta||{});return{tables:Object.values(o.tables).reduce((n,a)=>n+a.length,0),files:(o.files||[]).length}}
 async function eraseAll(){await tx(['rows','files','kv'],'readwrite',x=>{x.objectStore('rows').clear();x.objectStore('files').clear();x.objectStore('kv').clear()})}
 async function counts(){const rows=await tx(['rows'],'readonly',x=>req(x.objectStore('rows').getAll()));const c={};rows.forEach(r=>c[r.t]=(c[r.t]||0)+1);c._files=(await tx(['files'],'readonly',x=>req(x.objectStore('files').getAllKeys()))).length;return c}

 const user={id:'local',email:'This device',user_metadata:{}};
 return{from:t=>new Q(t),storage:{from:bucket},kvGet,kvSet,putRows,backup,restore,eraseAll,counts,user,
  putFile:(path,blob,type,name)=>tx(['files'],'readwrite',x=>{x.objectStore('files').put({path,blob,type,name})}),
  auth:{updateUser:async({data})=>{user.user_metadata={...user.user_metadata,...data};await kvSet('user_meta',user.user_metadata);return{data:{user},error:null}}},
  async init(){user.user_metadata=await kvGet('user_meta')||{};return user}}})();
