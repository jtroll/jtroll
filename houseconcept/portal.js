/* Reserve one small graphics context before expanding the encrypted model.
   Reuse it in Three.js, and explicitly release GPU resources on departure. */
(()=>{
 if(window.__HOUSE_GRAPHICS){window.__HOUSE_GRAPHICS.bindDeparture();return;}
 let pending=null,reservation=null,renderer=null,recovery=null;
 const api=window.__HOUSE_GRAPHICS={revision:301,attempts:0,reused:false,lost:false,stopped:false,disposals:0,restores:0};
 api.ensure=light=>{
  if(reservation&&!reservation.context.isContextLost()){api.reused=true;return Promise.resolve(reservation)}
  if(pending)return pending;
  pending=(async()=>{
   for(const delay of [0,300,1200]){
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    const options={alpha:false,depth:true,stencil:false,antialias:!light,preserveDrawingBuffer:!light,powerPreference:light?'low-power':'high-performance',failIfMajorPerformanceCaveat:false};
    api.attempts++;let context;
    try{context=canvas.getContext('webgl2',options)}catch(_){context=null}
    if(context){reservation={canvas,context};api.lost=false;api.stopped=false;return reservation}
   }
   const e=new Error('Graphics are unavailable in this browser session. Close this view and open the link directly in Safari or Chrome, then try again.');e.code='HOUSE_GRAPHICS_UNAVAILABLE';throw e;
  })().finally(()=>{pending=null});return pending;
 };
 api.attach=r=>{
  renderer=r;recovery=r.getContext().getExtension('WEBGL_lose_context');api.stopped=false;api.lost=r.getContext().isContextLost();api.bindDeparture();
  r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();api.lost=true;window.__WALK?.state.keys.clear()});
  r.domElement.addEventListener('webglcontextrestored',()=>{api.lost=false;api.restores++;window.__VIEWER?.invalidate()});
 };
 api.restore=()=>{if(renderer&&!api.stopped&&api.lost)recovery?.restoreContext()};
 api.dispose=()=>{
  if(api.stopped)return;api.stopped=true;api.disposals++;
  // End the context first: restored renderers can retain disposal listeners
  // for pre-loss objects, which WebKit must not try to delete in the new context.
  if(renderer)recovery?.loseContext();else reservation?.context.getExtension('WEBGL_lose_context')?.loseContext();
  const v=window.__VIEWER,geometries=new Set(),materials=new Set(),textures=new Set(),targets=new Set();
  window.__WALK?.state.keys.clear();
  v?.scene.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry);
   for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const x of Object.values(m))if(x?.isTexture)textures.add(x)}
   if(o.getRenderTarget)targets.add(o.getRenderTarget());
   if(o.shadow?.map)targets.add(o.shadow.map);
  });
  if(v?.scene.environment)textures.add(v.scene.environment);
  for(const t of targets)t.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
  const images=new Set();for(const t of textures){if(t.image?.close)images.add(t.image);t.dispose()}for(const image of images)image.close();
  v?.controls.dispose();
  if(renderer)renderer.dispose();
  reservation=null;renderer=null;recovery=null;window.__HOUSE_MODEL_BUFFER=null;
  if(window.__HOUSE_MODEL_URL){URL.revokeObjectURL(window.__HOUSE_MODEL_URL);window.__HOUSE_MODEL_URL=null}
 };
 // Keep back-forward cached pages resumable; discard only on a real departure.
 const departure=e=>{if(!e.persisted)api.dispose()},lock=e=>{if(e.target.closest?.('#portal-lock'))api.dispose()};
 api.bindDeparture=()=>{removeEventListener('pagehide',departure);addEventListener('pagehide',departure);document.removeEventListener('click',lock,true);document.addEventListener('click',lock,true)};
 api.bindDeparture();
})();

/* Public loader only. The viewer, physics and geometry are authenticated ciphertext. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('login'), password = $('password'), button = $('unlock');
  const message = $('message'), progress = $('progress');
  const script = document.currentScript;
  const base = new URL('.', script.src);
  const assetBase = new URL(script.dataset.assetBase || '.', script.src);
  const encoder = new TextEncoder();
  const bytes = str => Uint8Array.from(atob(str), char => char.charCodeAt(0));
  let busy = false;
  const quality=$('quality');
  const selected=new URL(location.href).searchParams.get('quality');
  if(quality&&['auto','mobile','full'].includes(selected))quality.value=selected;
  const isPhone=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))||navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches;
  const chooseProfile=()=>quality?.value==='full'?'full':quality?.value==='mobile'||isPhone()?'mobile':'full';
  let sizeManifest;
  const updateSize=()=>{if(!sizeManifest)return;const profile=chooseProfile()==='mobile'&&sizeManifest.mobile?sizeManifest.mobile:sizeManifest;$('size').textContent=Math.round((profile.model.reduce((s,p)=>s+p.bytes,0)+sizeManifest.viewer.bytes)/1000000)};
  quality?.addEventListener('change',updateSize);
  $('show').addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    $('show').textContent = show ? 'Hide' : 'Show';
    $('show').setAttribute('aria-label', `${show ? 'Hide' : 'Show'} password`);
    $('show').setAttribute('aria-pressed', String(show));
  });
  const tell = (text, error = false) => { message.textContent = text; message.classList.toggle('error', error); };
  async function get(path, root = base, signal) {
    const url = new URL(path, root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) throw Error('Invalid house file.');
    // Check the active release on every sign-in.
    const response = await fetch(url, path === 'manifest.json' ? {cache:'no-cache'} : {signal});
    if (!response.ok) throw Error('A house file could not be downloaded. Please try again.');
    return response;
  }
  // Only authenticated ciphertext goes into this named cache. Always recheck the manifest.
  const cacheName='houseconcept-encrypted-v1';
  const api=window.__HOUSE_STATUS={saved:0,fetched:0,fallback:false,preview:false,phase:'locked',recovered:0};
  const store=async()=>{try{return await caches.open(cacheName)}catch{api.fallback=true;return null}};
  const fileURL=item=>{
    const u=new URL(item.file,assetBase);
    if(u.origin!==assetBase.origin||!u.pathname.startsWith(assetBase.pathname)||!/^r[0-9]+-[0-9a-f]{12}-(viewer|(?:mobile-)?model-[0-9]+)\.bin$/.test(item.file))throw Error('Invalid model file.');
    return u.href;
  };
  async function discardOthers(cache,manifest){
    if(!cache)return;
    try{
      const valid=new Set([manifest.viewer,...manifest.model,...(manifest.mobile?.model||[])].map(fileURL));
      for(const r of await cache.keys()){
        if(r.url.startsWith(assetBase.href)&&!valid.has(r.url))await cache.delete(r);
      }
    }catch{api.fallback=true}
  }
  async function part(cache,key,item,build,signal){
    const id=fileURL(item);
    const open=async b=>{
      if(b.byteLength!==item.bytes)throw Error('Incomplete download. Please try again.');
      return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(item.iv),additionalData:encoder.encode('houseconcept:1:'+(item.aadBuild||build)+':'+item.id)},key,b);
    };
    let hit;
    if(cache)try{hit=await cache.match(id)}catch{api.fallback=true}
    if(hit){
      try {
        const b=await hit.arrayBuffer();
        const data=await open(b);
        api.saved++;
        return {data,saved:true};
      } catch(e) {
        // A wrong password must not invalidate a correct cached viewer.
        if(item.id!=='viewer')await cache.delete(id).catch(()=>{});
        api.recovered++;
      }
    }
    const fresh=async reload=>{
      const res=await fetch(id,{signal,cache:reload?'reload':'default'});
      if(!res.ok)throw Error('A house file could not be downloaded. Please try again.');
      const b=await res.arrayBuffer();
      const data=await open(b);
      if(cache&&!signal.aborted)try{
        await cache.put(id,new Response(b,{headers:{'Content-Type':'application/octet-stream'}}));
      }catch{api.fallback=true}
      api.fetched++;
      return {data,saved:false};
    };
    try{return await fresh(!!hit)}
    catch(e){if(hit||signal.aborted||item.id==='viewer'||e.name!=='OperationError')throw e;return fresh(true)}
  }
  const mb=n=>Math.round(n/1e6);
  async function inflate(input,target,format='gzip'){
    const reader=input.pipeThrough(new DecompressionStream(format)).getReader();
    let offset=0;
    try{
      for(;;){
        const {done,value}=await reader.read();
        if(done)break;
        if(offset+value.length>target.length)throw Error('Unexpected model size. Please reload.');
        target.set(value,offset);offset+=value.length;
      }
      if(offset!==target.length)throw Error('Incomplete house model. Please try again.');
    } catch(e){await reader.cancel().catch(()=>{});throw e}
    finally{reader.releaseLock()}
  }
  function packetStream(profile,parts,limit,obtain,signal,progress){
    const queue=[];let next=0;
    function fill(){
      while(queue.length<limit&&next<parts.length&&!signal.aborted){
        const item=parts[next++];
        queue.push(obtain(item).then(x=>{progress(item,x.saved);return x},error=>({error})));
      }
    }
    fill();
    return new ReadableStream({async pull(controller){
      if(!queue.length){controller.close();return}
      const p=await queue.shift();
      if(p.error){controller.error(p.error);return}
      controller.enqueue(new Uint8Array(p.data));fill();
    }});
  }
  async function streamModel(manifest,profile,cache,key,stop,meta,choice){
    const {signal}=stop,parts=profile.model,limit=profile===manifest.mobile?2:3;
    const obtain=item=>part(cache,key,item,manifest.build,signal);
    if(!Number.isSafeInteger(profile.modelBytes)||profile.modelBytes<20||profile.modelBytes>2**31||!parts.length)throw Error('Invalid model size.');
    const output=new Uint8Array(profile.modelBytes);
    let progressive=false;
    if(meta?.runs)try{new DecompressionStream('deflate-raw');progressive=true}catch{}
    let seen=0,total=parts.reduce((s,p)=>s+p.bytes,0),net=0,local=0;
    const describe=()=>{
      const detail=local&&net?'Using saved files and downloading updates':local?'Opening saved model':'Downloading model';
      return detail+' · '+mb(seen)+' of '+mb(total)+' MB';
    };
    function update(item,hit){
      seen+=item.bytes;if(hit)local+=item.bytes;else net+=item.bytes;
      if(!signal.aborted){progress.value=seen/total*100;tell(describe())}
    }
    if(!progressive){
      api.mode='sequential';
      await inflate(packetStream(profile,parts,limit,obtain,signal,update),output);
      await discardOthers(cache,manifest);
      return output.buffer;
    }
    api.mode='progressive';
    let expected=0;
    const all=meta.runs.map(([group,start,size,length],i)=>{
      if(start!==expected||size<1||parts[i]?.bytes!==length+16)throw Error('Unexpected model part. Please refresh.');
      expected+=size;
      return {group,start,size,i,part:parts[i]};
    });
    if(expected!==output.byteLength||all.length!==parts.length)throw Error('Unexpected model layout.');
    const later=all.filter(p=>p.group.startsWith(choice.other+'-'));
    const first=all.filter(p=>!later.includes(p));
    const rank=p=>p.group===choice.state+'-'+choice.focus?0:p.group==='base'?1:2;
    first.sort((a,b)=>rank(a)-rank(b));
    total=first.reduce((s,p)=>s+p.part.bytes,0);
    api.firstBytes=total;api.remainingBytes=later.reduce((s,p)=>s+p.part.bytes,0);
    api.firstGroup=first[0].group;api.firstCount=first.length;api.remainingCount=later.length;
    async function run(list,changed,lanes){
      let index=0,failed;
      async function worker(){
        while(index<list.length&&!failed&&!signal.aborted){
          const {part,start,size,i}=list[index++];
          try{
            const {data,saved}=await obtain(part);
            const last=i===all.length-1;
            const bytes=new Uint8Array(data,i===0?10:0,data.byteLength-(i===0?10:0)-(last?8:0));
            const raw=new Blob(last?[bytes]:[bytes,new Uint8Array([1,0,0,255,255])]).stream();
            await inflate(raw,output.subarray(start,start+size),'deflate-raw');
            changed(part,saved);
          }catch(e){failed=e}
        }
      }
      await Promise.all(Array.from({length:lanes},worker));
      if(failed)throw failed;
      if(signal.aborted)throw Error('Loading stopped.');
    }
    await run(first,update,limit);
    api.phase='selected';
    const lo=later[0].start,hi=later.at(-1).start+later.at(-1).size;
    if(later.some((p,i)=>i&&later[i-1].start+later[i-1].size!==p.start))throw Error('Invalid deferred range.');
    const pending=[];
    let inFlight=null;
    const stream=window.__HOUSE_STREAM={
      choice,complete:false,failed:false,
      slice(buffer,a,b){
        const view=buffer.slice(a,b);
        if(!this.complete&&a>=lo&&a<hi){
          if(b>hi)throw Error('Inconsistent geometry range.');
          pending.push([a,new Uint8Array(view)]);
        }
        return view;
      },
      start(){
        if(inFlight)return inFlight;
        api.phase='background';this.failed=false;let count=0;
        inFlight=run(later,part=>{count+=part.bytes;api.backgroundRead=count;this.notify?.()},limit).then(async()=>{
          // Publish all of the other comparison's attributes in one turn, before it can be shown.
          for(const [offset,view] of pending)view.set(output.subarray(offset,offset+view.byteLength));
          pending.length=0;
          this.complete=true;api.phase='ready';
          performance.mark('house-rest-ready');this.notify?.();
          await discardOthers(cache,manifest);
          if(window.__HOUSE_STREAM===this)delete window.__HOUSE_STREAM;
          return true;
        }).catch(()=>{
          this.failed=true;api.phase='retry';inFlight=null;this.notify?.();return false
        });
        return inFlight;
      }
    };
    return output.buffer;
  }

  get('manifest.json').then(r=>r.json()).then(m=>{sizeManifest=m;updateSize()}).catch(()=>{});
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    if (!window.isSecureContext || !crypto.subtle || !window.DecompressionStream) {
      tell('Please open this page in a current version of Chrome, Edge, Firefox or Safari over HTTPS.', true); return;
    }
    busy = true; button.disabled = true; password.disabled = true;
    tell('Unlocking…');
    const stop = new AbortController();
    try {
      const manifest = await (await get('manifest.json')).json();
      if (manifest.format !== 1 || manifest.iterations !== 600000) throw Error('Please refresh to load the latest house viewer.');
      const profileName=chooseProfile()==='mobile'&&manifest.mobile?'mobile':'full';
      const profile=profileName==='mobile'?manifest.mobile:manifest;
      const material = await crypto.subtle.importKey('raw',encoder.encode(password.value),'PBKDF2',false,['deriveKey']);
      const key = await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(manifest.salt),iterations:manifest.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
      const cache=await store();
      let viewer;
      try { viewer=await part(cache,key,manifest.viewer,manifest.build,stop.signal); }
      catch(error) { if(error.name==='OperationError')throw Error('That password didn’t unlock the house. Please try again.'); throw error; }
      password.value='';form.hidden=true;progress.hidden=false;progress.value=0;
      tell(viewer.saved?'Opening saved model…':'Preparing the preview…');
      performance.mark('house-authenticated');
      let html=await new Response(new Blob([viewer.data]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      viewer=null;
      // The data and thumbnails only exist inside the authenticated encrypted viewer.
      const marker='<!--summit-private-assets:';
      const begin=html.indexOf(marker),end=begin<0?-1:html.indexOf('-->',begin);
      let meta=null;
      const params=new URL(location.href).searchParams,room=params.get('room')||'';
      const state=room.startsWith('today-')?'today':room.startsWith('proposed-')||params.get('comparison')==='proposed'?'proposed':'today';
      const yard=state==='proposed'&&params.get('view')==='backyard'&&!room;
      const choice={state,other:state==='today'?'proposed':'today',focus:room.match(/-(upper|lower|garage)-/)?.[1]||'garden'};
      if(begin>=0&&end>begin){
        const bundle=JSON.parse(html.slice(begin+marker.length,end));
        meta=bundle[profileName];
        const picture=meta.previews[yard?'backyard':state==='today'?'home':'proposed'];
        const name=yard?'Proposed backyard':state==='today'?'Today':'Proposed';
        const img=$('house-cover');
        window.__HOUSE_PREVIEW={picture,name};
        img.src=picture;img.alt=name+' · property preview';
        $('cover-name').textContent=name;
        $('cover-sub').textContent=room?'Opening the selected room':'Opening the interactive view';
        document.body.classList.add('unlocking');
        $('quick-lock').onclick=()=>location.reload();
        api.preview=true;api.phase='preview';performance.mark('house-preview');
        await img.decode().catch(()=>{});
        html=html.slice(0,begin)+html.slice(end+3);
        meta={runs:meta.runs};
      }
      const setup=window.__HOUSE_GRAPHICS.ensure(profileName==='mobile');
      const [model]=await Promise.all([streamModel(manifest,profile,cache,key,stop,meta,choice),setup]);
      window.__HOUSE_PROFILE=profileName;
      window.__HOUSE_MODEL_BUFFER=model;
      tell('Preparing the view…');
      document.open();document.write(html);document.close();
    } catch(error) {
      stop.abort();window.__HOUSE_GRAPHICS.dispose();
      delete window.__HOUSE_STREAM;delete window.__HOUSE_PREVIEW;window.__HOUSE_MODEL_BUFFER=null;
      document.body.classList.remove('unlocking');$('house-cover')?.removeAttribute('src');
      api.phase='locked';api.preview=false;progress.value=0;
      form.hidden=false;progress.hidden=true;password.disabled=false;button.disabled=false;busy=false;
      tell(error.name==='OperationError'?'A house file could not be verified. Please try again.':error.message==='Failed to fetch'?'The download was interrupted. Please try again.':error.message||'Please reload and try again.',true);
      password.focus();
    }
  });
})();
