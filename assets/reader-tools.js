(() => {
  const q = selector => document.querySelector(selector);
  const tools = q('.reader-tools'), body = q('.article-body');
  if (!tools || !body) return;
  const path = tools.dataset.path;
  const endpoint = q('.essay-signup').dataset.service + '/reactions';
  const preview = q('.essay-signup').hasAttribute('data-preview');
  const previewRecords = new Map();
  const visibilityPrefix = preview ? 'jt.preview.show.' : 'jt.show.';
  const panel = q('#passages'), list = q('.passage-list'), menu = q('.selection-actions');
  const heart = q('[data-like]'), toast = q('.reader-toast');
  const content = body.textContent;
  // Keep the same three actions, in header order, as the pill docks.
  const pill = tools.cloneNode(true);
  pill.classList.add('reader-pill');
  pill.querySelector('[data-news]').remove();
  const anchor = document.createElement('div');
  anchor.className = 'reader-anchor';
  const lowerLike = pill.querySelector('[data-like]');
  const lowerShare = pill.querySelector('[data-share]');
  const lowerHighlights = pill.querySelector('[data-show]');
  lowerHighlights.title = 'Highlights';
  // Only new reactions belong to the reader service. Carry over the original
  // post's aggregate once, without attributing any of those likes to a visitor.
  const originalLikes = Number(tools.dataset.originalLikes) || 0;
  function renderLikes(like) {
    const count = originalLikes + (like?.total || 0);
    const action = like?.mine ? 'Unlike this essay' : 'Like this essay';
    const origin = originalLikes ? ', including ' + originalLikes + ' from the original post' : '';
    const label = action + ', ' + count + (count === 1 ? ' like' : ' likes') + origin;
    for (const button of [heart, lowerLike]) {
      button.setAttribute('aria-pressed', String(!!like?.mine));
      button.setAttribute('aria-label', label);
      button.title = originalLikes ? label : action;
      button.querySelector('[data-count]').textContent = count || (button === heart ? 'Like' : '');
    }
  }
  renderLikes();
  anchor.append(pill);
  q('.article-back').append(anchor);
  const shareButton = tools.querySelector('[data-share]');
  lowerShare.onclick = () => shareButton.click();
  lowerShare.title = 'Share this essay';
  new MutationObserver(() => {
    if (shareButton.classList.contains('is-copied')) tell('Link copied');
  }).observe(shareButton, {attributes:true, attributeFilter:['class']});

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(any-pointer: coarse), (max-width: 760px)');
  let state = 'top', motion, scrollFrame;
  function placePill() {
    scrollFrame = 0;
    const nearEnd = anchor.getBoundingClientRect().top <= innerHeight - 48;
    const next = nearEnd ? 'footer' : tools.getBoundingClientRect().bottom <= 0 ? 'floating' : 'top';
    if (state === next) return;
    const before = pill.getBoundingClientRect();
    const previous = state;
    state = next;
    motion?.cancel();
    pill.classList.remove('is-leaving');
    pill.classList.toggle('is-floating', next === 'floating');
    if (reduced.matches || !pill.animate) return;
    const easing = 'cubic-bezier(.2,.82,.22,1)';
    const tucked = {opacity:0, transform:'translateY(14px) scale(.92)'};
    const still = {opacity:1, transform:'none'};
    if (previous === 'top' && next === 'floating') {
      motion = pill.animate([tucked, still], {duration:300,easing});
    } else if (previous === 'floating' && next === 'top') {
      // Keep the exiting pill fixed until it has faded below the text.
      pill.classList.add('is-floating','is-leaving');
      motion = pill.animate([still,tucked], {duration:170,easing:'ease-in'});
      motion.onfinish = () => {
        if (state === 'top') pill.classList.remove('is-floating','is-leaving');
      };
    } else if (next === 'floating' || previous === 'floating') {
      const after = pill.getBoundingClientRect();
      const dx = before.left - after.left, dy = before.top - after.top;
      // Avoid flying across the viewport on anchor jumps and fast flings.
      if (Math.abs(dy) < 100) {
        motion = pill.animate([{transform:'translate('+dx+'px,'+dy+'px)'},still], {duration:340,easing});
      } else {
        motion = pill.animate([{opacity:0},still], {duration:160});
      }
    }
  }
  function schedulePill() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(placePill);
  }
  window.addEventListener('scroll',schedulePill,{passive:true});
  window.addEventListener('resize',schedulePill);
  window.addEventListener('pageshow',schedulePill);
  if (window.ResizeObserver) new ResizeObserver(schedulePill).observe(body);
  placePill();
  const storageKey = 'jt.reader.' + path;
  const visibility = { mine: true, others: false };
  let key, timer, busy = false, selected = '', shared = '', records = [], online = false, requestID = 0;
  try {
    const savedKey=localStorage.getItem(storageKey);
    key=/^[0-9a-f]{64}$/.test(savedKey) ? savedKey : '';
    for (const group in visibility) {
      const saved = localStorage.getItem(visibilityPrefix + group);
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
  function offsetAt(node, offset) {
    const prefix = document.createRange();
    prefix.selectNodeContents(body);
    prefix.setEnd(node, offset);
    return prefix.toString().length;
  }
  function passage(at,end) {
    const text = content.slice(at,end);
    return at + '-' + text.length + '-' + checksum(text);
  }
  function currentSelection() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return null;
    const range = s.getRangeAt(0);
    if (!body.contains(range.commonAncestorContainer)) return null;
    const raw = range.toString(), text = raw.trim();
    if (text.length < 3 || text.length > 1000) return null;
    const at = offsetAt(range.startContainer,range.startOffset) + raw.length - raw.trimStart().length;
    const mark = passage(at,at+text.length);
    return fromMark(mark) ? {mark, range} : null;
  }
  const visible = r => (visibility.mine && r.mine) || (visibility.others && r.total > r.mine);
  // Use the same ranges for painting and for the sheet. A shared link can
  // point to an unsaved passage or to one that's already in the list.
  function activePassages() {
    const active=records.filter(visible);
    if (shared && !active.some(r=>r.mark===shared)) {
      const jump=records.find(r=>r.mark===shared) || fromMark(shared);
      if (jump) active.push(jump);
    }
    return active;
  }
  let picking=false, firstWord, draft, needsPaint=false;
  function paint() {
    needsPaint=false;
    body.querySelectorAll('mark[data-marked]').forEach(m => m.replaceWith(m.firstChild));
    body.normalize();
    const active = activePassages();
    if (draft) {
      const same=active.findIndex(r=>r.at===draft.at && r.end===draft.end);
      if (same>=0) active.splice(same,1);
      active.unshift(draft);
    }
    if (!active.length) return;
    // Split each affected text node only at boundaries. Inline links, italics
    // and overlapping highlights keep their structure.
    const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    let offset = 0;
    const focusStops=new Set();
    for (const node of nodes) {
      const start = offset, end = offset += node.length;
      const hits = active.filter(r => r.at < end && r.end > start);
      if (!hits.length || !node.data.trim()) continue;
      const cuts = [...new Set([start,end,...hits.flatMap(r => [Math.max(start,r.at),Math.min(end,r.end)])])].sort((a,b)=>a-b);
      const fragment = document.createDocumentFragment();
      for (let i=1; i<cuts.length; i++) {
        const a=cuts[i-1], b=cuts[i], text=node.data.slice(a-start,b-start);
        const overlap = hits.filter(r => r.at < b && r.end > a);
        const hit = overlap.find(r => r === draft) || overlap.find(r => r.mark === shared) || overlap.find(r => r.mine && visibility.mine) || overlap[0];
        if (!hit) { fragment.append(text); continue; }
        const m=document.createElement('mark');
        m.dataset.marked = hit === draft ? 'draft' : hit.mark === shared ? 'jump' : hit.mine && visibility.mine ? 'me' : 'them';
        m.dataset.id=hit.mark;
        // Match the ink to distinct visible passages, even on links and while
        // previewing a selection. Saving the same quote again adds no layer.
        if (overlap.length>1) m.dataset.layers=String(Math.min(overlap.length,3));
        if (!picking && text.trim()) {
          // Multiple saves of one quote strengthen its underline but still
          // offer just one action. Never add up readers across different quotes.
          const popular=visibility.others && overlap.some(r=>r.total>1);
          if (popular || overlap.length>1 && visibility.others && overlap.some(r=>r.total>r.mine)) {
            m.setAttribute('data-emphasis','');
          }
          if (overlap.length>1 && !node.parentElement.closest('a')) {
            m.dataset.overlap=String(a);
            const group=overlap.map(r=>r.mark).join(' ');
            if (!focusStops.has(group)) {
              focusStops.add(group);
              m.tabIndex=0;
              m.setAttribute('role','button');
              m.setAttribute('aria-haspopup','dialog');
              m.setAttribute('aria-label',text.trim()+', show '+overlap.length+' overlapping highlights');
            }
          }
        }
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
  let passageOffset=null;
  function renderList() {
    const local=passageOffset!==null;
    const items=local ? activePassages().filter(r=>r.at<=passageOffset && passageOffset<r.end) : records.filter(visible);
    panel.classList.toggle('is-overlap',local);
    q('[data-here-count]').textContent=local ? items.length+(items.length===1?' passage here':' passages here') : '';
    for (const el of panel.querySelectorAll('[data-group]')) {
      const group=el.dataset.group, own=group==='mine';
      const count=records.filter(r=>own?r.mine:r.total>r.mine).length;
      el.textContent=(own?'Yours':'Other readers')+' · '+count;
      el.setAttribute('aria-pressed',String(visibility[group]));
    }
    list.replaceChildren();
    for (const r of items) {
      const row=document.createElement('div'), by=document.createElement('small');
      by.textContent=!r.total?'Shared passage':r.mine ? (r.total===1?'You':'You and '+(r.total-1)+' more') :
        r.total+(r.total===1?' reader':' readers');
      row.append(by,button(r.text,()=>jumpTo(r.mark),'quote'),button('Share ↗',()=>share(r.mark)));
      row.append(button(r.mine?'Remove':'Highlight publicly',()=>change(r.mark,!r.mine)));
      list.append(row);
    }
    if (!list.children.length) {
      const empty=document.createElement('p');
      empty.textContent=local?'No highlights left here.':!online?'Couldn’t load highlights. Try again in a moment.':
        !visibility.mine&&!visibility.others?'Choose whose highlights to show.':
        !visibility.mine?'No one else has highlighted a passage yet.':
        (touch.matches?'Tap “Add a highlight” to choose the first and last words of a passage.':'Select a few words in the essay to highlight or share them.')+' Highlights are public and anonymous.';
      list.append(empty);
    }
  }
  function showGroup(group,on) {
    visibility[group]=on;
    try { localStorage.setItem(visibilityPrefix+group,String(on)); } catch {}
  }
  async function request(update={}) {
    // Keep passive visits out of persistent storage. Reuse existing ownership
    // keys, including ones written by another open tab, on the first save.
    if (update.mark && !key && !preview) {
      try {
        const prior=localStorage.getItem(storageKey);
        const id=/^[0-9a-f]{64}$/.test(prior) ? prior :
          Array.from(crypto.getRandomValues(new Uint8Array(32)), x=>x.toString(16).padStart(2,'0')).join('');
        localStorage.setItem(storageKey,id);
        key=id;
      } catch { throw Error('Allow browser storage to save likes and highlights.'); }
    }
    const seq=++requestID;
    if (preview && update.mark) {
      if (update.active) previewRecords.set(update.mark, {mark:update.mark,total:1,mine:true});
      else previewRecords.delete(update.mark);
    }
    const response=preview ? {ok:true,json:async()=>({results:[...previewRecords.values()]})} : await fetch(endpoint,{
      method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({path,key:key||undefined,...update}),signal:AbortSignal.timeout(14000)
    });
    if (!response.ok) {
      const reason=response.status===429?'Too many requests. Please wait a few minutes.':
        response.status===422?'This passage has changed. Refresh the essay and try again.':
        'Couldn’t save that. Please try again.';
      throw Object.assign(Error(reason),{readerMessage:reason});
    }
    const data=await response.json();
    if (seq!==requestID) return;
    online=true;
    renderLikes(data.results.find(r=>r.mark==='heart'));
    records=data.results.map(r=>{
      const anchor=fromMark(r.mark);
      return anchor && {...anchor,...r};
    }).filter(Boolean).sort((a,b)=>a.at-b.at);
    if (update.mark && update.mark!=='heart') {
      if (update.active && !records.some(r=>r.mark===update.mark && r.mine)) throw Error('Highlight limit reached.');
      if (update.active) showGroup('mine',true);
      shared='';
    }
    if (getSelection().isCollapsed) paint(); else needsPaint=true;
    if (panel.open) renderList();
  }
  async function change(mark,active) {
    if (busy) return;
    busy=true;
    try {
      await request({mark,active});
      if (mark==='heart') {
        for (const button of [heart,lowerLike]) button.classList.toggle('beat',active);
        tell(active?'Liked':'Like removed');
      } else if (!panel.open) tell(active?'Highlighted anonymously':'Highlight removed');
    } catch(e) {
      const message=e.readerMessage || (key?'Couldn’t save that. Please try again.':e.message);
      if (panel.open) { const msg=document.createElement('p'); msg.textContent=message; list.prepend(msg); }
      else tell(message);
    } finally {busy=false;}
  }
  function refresh() {
    if (!busy && document.visibilityState==='visible') request().catch(()=>{ online=false; if (panel.open) renderList(); });
  }
  lowerLike.onclick=heart.onclick=()=>change('heart',heart.getAttribute('aria-pressed')!=='true');
  function openPassages(offset=null) {
    hide();
    passageOffset=offset;
    renderList();
    if (!panel.open) panel.showModal();
    else q('[data-group="mine"]').focus({preventScroll:true});
    list.scrollTop=0;
    if (!online) refresh();
  }
  lowerHighlights.onclick=q('[data-show]').onclick=q('[data-all-passages]').onclick=()=>openPassages();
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
  let frame, pressed = false, releaseTimer, collapseTimer;
  const markButton = q('[data-mark]'), hint = q('[data-pick-hint]');
  function labelAction(mark) {
    markButton.textContent=records.some(r=>r.mark===mark&&r.mine)?'Remove':'Highlight publicly';
  }
  function hide() {
    clearTimeout(collapseTimer);
    menu.hidden=true;
    selected='';
    pill.classList.remove('is-selecting');
    if (picking) {
      picking=false;
      firstWord=null;
      hint.textContent='';
      body.classList.remove('is-picking');
      menu.classList.remove('is-picking');
      if (draft) { draft=null; paint(); }
    }
  }
  // A tap on either end of a passage works even in browsers where the
  // native text-selection menu takes over the next touch.
  q('[data-pick]').onclick=()=>{
    panel.close();
    getSelection().removeAllRanges();
    picking=true;
    body.classList.add('is-picking');
    menu.classList.add('is-picking');
    menu.style.removeProperty('top');
    menu.style.removeProperty('left');
    hint.textContent='Tap the first word';
    menu.hidden=false;
    pill.classList.add('is-selecting');
    const rect=body.getBoundingClientRect();
    if (rect.top>innerHeight-135 || rect.bottom<90) {
      body.scrollIntoView({block:rect.bottom<90?'end':'start'});
    }
  };
  function wordAt(x,y) {
    const pos=document.caretPositionFromPoint?.(x,y);
    const range=pos ? null : document.caretRangeFromPoint?.(x,y);
    const node=pos?.offsetNode || range?.startContainer;
    if (!node || node.nodeType!==Node.TEXT_NODE || !body.contains(node)) return;
    const index=offsetAt(node, pos?.offset ?? range.startOffset);
    // Work against the same text as stored highlights, across inline tags.
    let at=index, end=index;
    while (at>0 && !/\s/.test(content[at-1])) at--;
    while (end<content.length && !/\s/.test(content[end])) end++;
    if (at<end) return {at,end};
  }
  body.addEventListener('click',e=>{
    if (!picking) return;
    e.preventDefault();
    const word=wordAt(e.clientX,e.clientY);
    if (!word) return;
    if (!firstWord) {
      draft=firstWord=word;
      hint.textContent='Tap the last word';
    } else {
      const at=Math.min(firstWord.at,word.at), end=Math.max(firstWord.end,word.end);
      if (end-at<3 || end-at>1000) {
        tell(end-at<3?'Choose at least 3 characters.':'Choose a shorter passage (up to 1,000 characters).');
        return;
      }
      draft={at,end};
      selected=passage(at,end);
      labelAction(selected);
      hint.textContent='';
    }
    paint();
  });
  function position(mark,rect) {
    const viewport=window.visualViewport;
    const top=viewport?.offsetTop || 0, bottom=top+(viewport?.height || innerHeight);
    if (!rect || rect.bottom<top || rect.top>bottom || panel.open) return hide();
    clearTimeout(collapseTimer);
    selected=mark;
    labelAction(mark);
    menu.hidden=false;
    pill.classList.add('is-selecting');
    if (touch.matches) {
      // Keep the native selection handles and the OS copy menu usable.
      const inset = parseFloat(getComputedStyle(menu).marginBottom) || 0;
      const y = bottom - menu.offsetHeight - inset;
      const above = rect.bottom > y-44 && rect.top > top+menu.offsetHeight+72;
      menu.style.top=(above ? top+inset : y)+'px';
      menu.style.left=((viewport?.offsetLeft || 0)+((viewport?.width || innerWidth)-menu.offsetWidth)/2)+'px';
    } else {
      menu.style.left=Math.max(10,Math.min(innerWidth-menu.offsetWidth-10,rect.left+(rect.width-menu.offsetWidth)/2))+'px';
      const y=rect.top-menu.offsetHeight-10;
      menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,y>=8?y:rect.bottom+10))+'px';
    }
  }
  function showSelection() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if (pressed || picking) return;
      if (needsPaint && getSelection().isCollapsed) paint();
      const found=currentSelection();
      if (found) {
        position(found.mark,found.range.getBoundingClientRect());
      } else if (!menu.contains(document.activeElement)) {
        // Some touch browsers collapse the range before dispatching click.
        if (touch.matches && selected && getSelection().isCollapsed) {
          clearTimeout(collapseTimer);
          collapseTimer=setTimeout(hide,350);
        } else hide();
      }
    });
  }
  function hold() {
    clearTimeout(collapseTimer);
    clearTimeout(releaseTimer);
    pressed=true;
  }
  function release() {
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(()=>{ pressed=false; showSelection(); },400);
  }
  menu.addEventListener('pointerdown',hold);
  menu.addEventListener('mousedown',e=>e.preventDefault());
  // A native selection can consume the synthetic click on touch screens.
  // Complete a stationary tap on touchend, preserving the share gesture.
  let tap;
  menu.addEventListener('touchstart',e=>{
    tap = e.touches.length === 1 ? e.touches[0] : null;
    if (tap) hold();
  },{passive:true});
  menu.addEventListener('touchend',e=>{
    const end=e.changedTouches[0], button=e.target.closest('button');
    if (tap && button && end && end.identifier===tap.identifier &&
        Math.hypot(tap.clientX-end.clientX,tap.clientY-end.clientY)<10 && e.cancelable) {
      e.preventDefault();
      button.click();
    } else release();
    tap=null;
  },{passive:false});
  menu.addEventListener('touchcancel',()=>{ tap=null; release(); });
  window.addEventListener('pointerup',()=>{ if(pressed) release(); });
  window.addEventListener('pointercancel',()=>{ if(pressed) release(); });
  function act(action) {
    const mark=selected;
    clearTimeout(releaseTimer);
    pressed=false;
    hide();
    getSelection().removeAllRanges();
    if (mark) action(mark);
  }
  markButton.onclick=()=>act(mark=>change(mark,!records.some(r=>r.mark===mark&&r.mine)));
  q('[data-send]').onclick=()=>act(share);
  q('[data-dismiss]').onclick=()=>act(()=>{});
  menu.addEventListener('focusout',e=>{
    if (!picking && e.relatedTarget && !menu.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('selectionchange',showSelection);
  body.addEventListener('touchend',showSelection,{passive:true});
  document.addEventListener('click',e=>{
    if (picking || menu.contains(e.target) || !getSelection().isCollapsed) return;
    const m=e.target.closest('mark[data-marked]');
    if (m && !e.target.closest('a')) {
      cancelAnimationFrame(frame);
      if (m.hasAttribute('data-overlap')) openPassages(Number(m.dataset.overlap));
      else position(m.dataset.id,m.getBoundingClientRect());
    } else if (!panel.open) hide();
  });
  document.addEventListener('keydown',e=>{
    if ((e.key==='Enter'||e.key===' ') && e.target.matches?.('mark[data-overlap][role="button"]')) {
      e.preventDefault();
      if (!e.repeat) openPassages(Number(e.target.dataset.overlap));
      return;
    }
    if(e.key==='Escape' && !menu.hidden) act(()=>{});
    if(e.key==='Tab' && !menu.hidden && !menu.contains(document.activeElement)){
      e.preventDefault(); (hint.textContent ? q('[data-dismiss]') : markButton).focus({preventScroll:true});
    }
  });
  function reposition() {
    if (!menu.hidden) showSelection();
  }
  window.addEventListener('scroll',reposition,{passive:true});
  window.addEventListener('resize',reposition);
  window.visualViewport?.addEventListener('resize',reposition);
  window.visualViewport?.addEventListener('scroll',reposition);
  window.addEventListener('hashchange',openLink);
  window.addEventListener('focus',refresh);
  window.addEventListener('storage',e=>{
    if (e.key===storageKey || e.key===null) {
      key=/^[0-9a-f]{64}$/.test(e.newValue)?e.newValue:'';
      refresh();
    }
    for (const group in visibility) if (e.key===visibilityPrefix+group) {
      visibility[group]=e.newValue==='true';
      if (getSelection().isCollapsed) paint(); else needsPaint=true;
      if (panel.open) renderList();
    }
  });
  window.addEventListener('load',openLink,{once:true});
  refresh();
})();
