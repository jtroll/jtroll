(() => {
  const q = selector => document.querySelector(selector);
  const tools = q('.reader-tools'), body = q('.article-body');
  if (!tools || !body) return;
  const path = tools.dataset.path;
  const endpoint = q('.essay-signup').dataset.service + '/reactions';
  const panel = q('#passages'), list = q('.passage-list'), menu = q('.selection-actions');
  const heart = q('[data-like]'), toast = q('.reader-toast');
  const content = body.textContent;
  // A second chance to react after finishing, without a toolbar floating over the prose.
  const lower=tools.cloneNode(true);
  lower.querySelector('[data-news]').remove();
  document.querySelector('.article-back').append(lower);
  for (const name of ['like','show','share']) {
    const original=tools.querySelector('[data-'+name+']');
    const copy=lower.querySelector('[data-'+name+']');
    copy.onclick=()=>original.click();
    const mirror=()=>{
      copy.innerHTML=original.innerHTML;
      for (const attr of ['title','aria-label','aria-pressed','class']) {
        if (original.hasAttribute(attr)) copy.setAttribute(attr, original.getAttribute(attr));
      }
    };
    new MutationObserver(mirror).observe(original,{attributes:true,childList:true,subtree:true,characterData:true});
  }
  const storageKey = 'jt.reader.' + path;
  const visibility = { mine: true, others: false };
  let key, timer, busy = false, selected = '', shared = '', records = [], online = false, requestID = 0;
  try {
    key = localStorage.getItem(storageKey);
    if (!key) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(storageKey, key);
    }
    for (const group in visibility) {
      const saved = localStorage.getItem('jt.show.' + group);
      if (saved !== null) visibility[group] = saved === 'true';
    }
  } catch { key = null; }

  function tell(message) {
    clearTimeout(timer);
    toast.textContent = message;
    timer = setTimeout(() => toast.textContent = '', 3400);
  }
  // A passage link contains only its location, length and a text checksum.
  // Never display a stale offset against different text after an edit.
  function checksum(str) {
    let a = 2166136261, b = 5381;
    for (let i=0; i<str.length; i++) {
      a = Math.imul(a ^ str.charCodeAt(i), 16777619);
      b = Math.imul(b,33) ^ str.charCodeAt(i);
    }
    return [a,b].map(n => (n>>>0).toString(16).padStart(8,'0')).join('');
  }
  function fromMark(mark) {
    if (!/^\d{1,7}-\d{1,4}-[a-f0-9]{16}$/.test(mark)) return null;
    const [start,size,check] = mark.split('-'), at = Number(start), end = at + Number(size);
    const text = content.slice(at,end);
    if (text.length < 3 || text.length > 1000 || end > content.length || checksum(text) !== check) return null;
    return {mark,at,end,text};
  }
  function currentSelection() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return null;
    const range = s.getRangeAt(0);
    if (!body.contains(range.commonAncestorContainer)) return null;
    const prefix = document.createRange();
    prefix.selectNodeContents(body);
    prefix.setEnd(range.startContainer,range.startOffset);
    const raw = range.toString(), text = raw.trim();
    if (text.length < 3 || text.length > 1000) return null;
    const at = prefix.toString().length + raw.length - raw.trimStart().length;
    const mark = at + '-' + text.length + '-' + checksum(text);
    return fromMark(mark) ? {mark, range} : null;
  }
  const visible = r => (visibility.mine && r.mine) || (visibility.others && r.total > r.mine);
  function paint() {
    body.querySelectorAll('mark[data-marked]').forEach(m => m.replaceWith(m.firstChild));
    body.normalize();
    const active = records.filter(visible);
    const jump = shared && fromMark(shared);
    if (jump) active.unshift(jump);
    if (!active.length) return;
    // Split each affected text node only at boundaries. Inline links, italics
    // and overlapping highlights keep their structure.
    const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    let offset = 0;
    for (const node of nodes) {
      const start = offset, end = offset += node.length;
      const hits = active.filter(r => r.at < end && r.end > start);
      if (!hits.length || !node.data.trim()) continue;
      const cuts = [...new Set([start,end,...hits.flatMap(r => [Math.max(start,r.at),Math.min(end,r.end)])])].sort((a,b)=>a-b);
      const fragment = document.createDocumentFragment();
      for (let i=1; i<cuts.length; i++) {
        const a=cuts[i-1], b=cuts[i], text=node.data.slice(a-start,b-start);
        const overlap = hits.filter(r => r.at < b && r.end > a);
        const hit = overlap.find(r => r.mark === shared) || overlap.find(r => r.mine && visibility.mine) || overlap[0];
        if (!hit) { fragment.append(text); continue; }
        const m=document.createElement('mark');
        m.dataset.marked = hit.mark === shared ? 'jump' : hit.mine && visibility.mine ? 'me' : 'them';
        m.dataset.id=hit.mark;
        m.textContent=text;
        fragment.append(m);
      }
      node.replaceWith(fragment);
    }
  }
  function jumpTo(mark) {
    if (!fromMark(mark)) { tell('This passage has changed since it was shared.'); return; }
    if (panel.open) panel.close();
    shared=mark;
    paint();
    const node=body.querySelector('mark[data-marked="jump"]');
    if (node) node.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function openLink() {
    if (location.hash.startsWith('#highlight=')) jumpTo(location.hash.slice(11));
    else if (shared) { shared=''; paint(); }
  }
  async function share(mark) {
    const item = fromMark(mark);
    if (!item) return;
    const url = location.origin + path + '#highlight=' + mark;
    if (navigator.share) {
      try { await navigator.share({title: document.title, text: '“'+item.text+'”', url}); return; }
      catch(e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      if (panel.open) {
        const button=panel.querySelector('button:focus');
        if (button) { button.textContent='Link copied'; setTimeout(()=>button.textContent='Share ↗',1700); }
      } else tell('Passage link copied');
    } catch { window.prompt('Copy link to passage',url); }
  }
  function button(text,action,cls) {
    const el=document.createElement('button');
    el.type='button'; el.textContent=text; el.onclick=action;
    if (cls) el.className=cls;
    return el;
  }
  function renderList() {
    for (const el of panel.querySelectorAll('[data-group]')) {
      const group=el.dataset.group, own=group==='mine';
      const count=records.filter(r=>own?r.mine:r.total>r.mine).length;
      el.textContent=(own?'Yours':'Other readers')+' · '+count;
      el.setAttribute('aria-pressed',String(visibility[group]));
    }
    list.replaceChildren();
    for (const r of records.filter(visible)) {
      const row=document.createElement('div'), by=document.createElement('small');
      by.textContent=r.mine ? (r.total===1?'You':'You and '+(r.total-1)+' more') :
        r.total+(r.total===1?' reader':' readers');
      row.append(by,button(r.text,()=>jumpTo(r.mark),'quote'),button('Share ↗',()=>share(r.mark)));
      row.append(button(r.mine?'Remove':'Highlight publicly',()=>change(r.mark,!r.mine)));
      list.append(row);
    }
    if (!list.children.length) {
      const empty=document.createElement('p');
      empty.textContent=!online?'Couldn’t load highlights. Try again in a moment.':
        !visibility.mine&&!visibility.others?'Choose whose highlights to show.':
        !visibility.mine?'No one else has highlighted a passage yet.':
        'Select a few words in the essay to highlight them. Highlights are public and anonymous. You can also share a link without saving.';
      list.append(empty);
    }
  }
  function showGroup(group,on) {
    visibility[group]=on;
    try { localStorage.setItem('jt.show.'+group,String(on)); } catch {}
  }
  async function request(update={}) {
    if (!key) throw Error('Allow browser storage to save likes and highlights.');
    const seq=++requestID;
    const response=await fetch(endpoint,{
      method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({path,key,...update}),signal:AbortSignal.timeout(14000)
    });
    if (!response.ok) throw Error('Please try again in a moment.');
    const data=await response.json();
    if (seq!==requestID) return;
    online=true;
    const like=data.results.find(r=>r.mark==='heart');
    const liked=!!like?.mine, count=like?.total || 0;
    heart.setAttribute('aria-pressed',String(liked));
    heart.setAttribute('aria-label',(liked?'Unlike':'Like')+' this essay, '+count+' likes');
    heart.title=liked?'Unlike this essay':'Like this essay';
    q('[data-count]').textContent=count || 'Like';
    records=data.results.map(r=>{
      const anchor=fromMark(r.mark);
      return anchor && {...anchor,...r};
    }).filter(Boolean).sort((a,b)=>a.at-b.at);
    if (update.mark && update.mark!=='heart') {
      if (update.active && !records.some(r=>r.mark===update.mark && r.mine)) throw Error('Highlight limit reached.');
      if (update.active) showGroup('mine',true);
      shared='';
    }
    if (getSelection().isCollapsed) paint();
    if (panel.open) renderList();
  }
  async function change(mark,active) {
    if (busy) return;
    busy=true;
    try {
      await request({mark,active});
      if (mark==='heart') {
        heart.classList.toggle('beat',active);
        tell(active?'Liked':'Like removed');
      } else if (!panel.open) tell(active?'Highlighted anonymously':'Highlight removed');
    } catch(e) {
      const message=key?'Couldn’t save that. Please try again.':e.message;
      if (panel.open) { const msg=document.createElement('p'); msg.textContent=message; list.prepend(msg); }
      else tell(message);
    } finally {busy=false;}
  }
  function refresh() {
    if (!busy && document.visibilityState==='visible') request().catch(()=>{ online=false; if (panel.open) renderList(); });
  }
  heart.onclick=()=>change('heart',heart.getAttribute('aria-pressed')!=='true');
  q('[data-show]').onclick=()=>{ hide(); renderList(); panel.showModal(); if (!online) refresh(); };
  q('[data-close]').onclick=()=>panel.close();
  panel.onclick=e=>{
    if (e.target===panel) {
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) panel.close();
    }
  };
  for (const el of panel.querySelectorAll('[data-group]')) el.onclick=()=>{
    const group=el.dataset.group;
    showGroup(group,!visibility[group]); shared=''; paint(); renderList();
  };
  function hide() { menu.hidden=true; selected=''; }
  function position(mark,rect) {
    if (!rect || rect.bottom<0 || rect.top>innerHeight || panel.open) return hide();
    selected=mark;
    q('[data-mark]').textContent=records.some(r=>r.mark===mark&&r.mine)?'Remove':'Highlight publicly';
    menu.hidden=false;
    menu.style.left=Math.max(10,Math.min(innerWidth-menu.offsetWidth-10,rect.left+(rect.width-menu.offsetWidth)/2))+'px';
    const y=rect.top-menu.offsetHeight-10;
    menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,y>=8?y:rect.bottom+10))+'px';
  }
  let frame;
  function showSelection() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if (menu.contains(document.activeElement) && selected) return;
      const found=currentSelection();
      if (found) position(found.mark,found.range.getBoundingClientRect());
      else hide();
    });
  }
  menu.addEventListener('mousedown',e=>e.preventDefault());
  function act(action) {
    const mark=selected;
    hide();
    getSelection().removeAllRanges();
    action(mark);
  }
  q('[data-mark]').onclick=()=>act(mark=>change(mark,!records.some(r=>r.mark===mark&&r.mine)));
  q('[data-send]').onclick=()=>act(share);
  document.addEventListener('selectionchange',showSelection);
  body.addEventListener('touchend',showSelection,{passive:true});
  document.addEventListener('click',e=>{
    if (menu.contains(e.target) || !getSelection().isCollapsed) return;
    const m=e.target.closest('mark[data-marked]');
    if (m && !e.target.closest('a')) position(m.dataset.id,m.getBoundingClientRect());
    else if (!panel.open) hide();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') hide();
    if(e.key==='Tab' && !menu.hidden && !menu.contains(document.activeElement)){
      e.preventDefault(); q('[data-mark]').focus({preventScroll:true});
    }
  });
  window.addEventListener('scroll',showSelection,{passive:true});
  window.addEventListener('resize',showSelection);
  window.addEventListener('hashchange',openLink);
  window.addEventListener('focus',refresh);
  window.addEventListener('storage',e=>{
    if (e.key===storageKey && e.newValue) { key=e.newValue; refresh(); }
    for (const group in visibility) if (e.key==='jt.show.'+group) {
      visibility[group]=e.newValue==='true';
      if (getSelection().isCollapsed) paint();
      if (panel.open) renderList();
    }
  });
  window.addEventListener('load',openLink,{once:true});
  refresh();
})();
