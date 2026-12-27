'use strict';
const q = selector => document.querySelector(selector);
const paths = {
 out:'M5 19 19 5M6 5h13v13', play:'M6 4v16l14-8Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 plus:'M4 12h16M12 4v16', x:'M5 5l14 14M5 19 19 5', right:'M4 12h16M13 5l7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7',
 left:'M20 12H4m7-7-7 7 7 7', link:'M10 13a5 5 0 0 0 7.6.6l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.6-.6l-3 3a5 5 0 0 0 7 7l1.8-1.8'
};
const icon = id => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
if(edition.local)q('#pdf').hidden=false;
const collection = q('#collection');
const dialog = q('dialog');
const display=q('#piece');
let category = 'all', current;
const shareURL = id => 'https://nlnh-ai.github.io/aigen-portfolio/studio/#work-'+id;
const shareLabel = icon('link')+'공개 링크 복사';
q('#close').insertAdjacentHTML('beforebegin',`<button class="share" aria-live="polite">${shareLabel}</button>`);
q('.share').onclick=async()=>{
  const id=current.id;
  try{
    await navigator.clipboard.writeText(shareURL(id));
    if(current?.id===id)q('.share').textContent='복사 완료';
  }catch{window.prompt('이 작품의 공개 링크를 복사하세요.',shareURL(id));}
};
const available = item => (item.clips || []).filter(([id])=>edition.clips[id]);
const search=q('#search');
function visible(){
  const term=search.value.trim().toLowerCase();
  return pieces.filter(p=>(category==='all'||category===p.cat)&&
    (!term||[p.title,p.type,p.intro,p.body,...p.tags].join(' ').toLowerCase().includes(term)));
}
const photos = { rose:33,still:28,moon:42,teum:30,coffee:34,desk:50,enter:40,jelly:36,tide:43 };
const picture = (id,alt='') => `<img src="assets/${id}.webp" alt="${alt}" loading="lazy" style="object-position:50% ${photos[id]||50}%">`;

function poster(p,large=false){
  const id=p.id;
  let art;
  if(id==='movie'&&!large) art='<img class="duo" alt="" src="assets/duo.svg">';
  else if(id==='puzzle') art=`<div class="snow"><span>☾</span><b>눈길의 수수께끼</b><em>오늘의 세 칸</em></div>`;
  else if(id==='tracks') art=picture('night')+'<span class="mt">My Tracks</span>';
  else if(id==='event') art='<div class="ticket"><b>응모 비서</b><span>✓</span></div>';
  else if(id==='zeta') art='<div class="tarot"><b>☼</b><b>☽</b><b>✧</b></div>';
  else if(id==='proof') art='<div class="proof"><b>제출 대조표</b><i>✓</i><i>✓</i><i>✓</i></div>';
  else if(id==='pitch') art='<div class="keys"></div><b class="pitch-note">A4　440 Hz</b>';
  else if(id==='beat') art='<div class="pulse"><b>96</b>BPM</div>';
  else if(id==='rift') art=picture(id)+'<b class="rift-logo">RIFTSTATS</b>';
  else if(p.typographic) art=`<div class="typecover palette-${p.typographic}"><b>${p.title}</b><small>${p.type}</small></div>`;
  else if(!edition.local&&id==='dad') art='<div class="ties"><i></i><i></i></div><b class="stamp">아빠도 신입입니다</b>';
  else if(!edition.local&&id==='chat') art='<div class="bubbles"><small>내일 오전 9:01</small><b>메일 보냈어요?</b><b>아직 오늘인데요.</b></div>';
  else art=picture(id);
  const play = !!p.time;
  return `<div class="cover c-${id}" aria-hidden="true">${art}${!large&&play?`<span class="duration">${icon('play')}${p.time}</span>`:''}</div>`;
}

function render(){
  const items=visible();
  q('#count').textContent=items.length;
  document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===category));
  collection.innerHTML=items.map(p=>`<button class="item" data-open="${p.id}">
    ${poster(p)}<span class="caption"><span class="title">${p.title}</span>
    <span class="meta">${kinds[p.cat]}<i></i>${p.type}</span></span>${icon('out')}</button>`).join('')||
    '<p class="empty">이 분야에서 일치하는 작품이 없습니다. <button data-clear>전체 보기</button></p>';
}
search.addEventListener('input',render);
q('#filters').innerHTML=Object.entries(kinds).map(([key,title])=>`<button data-filter="${key}">${title}</button>`).join('');
render();

function sample(id){
  if(id==='puzzle')return `<div class="sample"><b>미니 노노그램 · 5 × 5</b><p>숫자만큼 연속된 칸을 칠하세요. 다시 누르면 지워집니다.</p><div class="puzzle">
  ${Array.from({length:36},(_,n)=>{
    const col=n%6,row=Math.floor(n/6);
    if(!col||!row)return `<span>${['',1,3,5,3,1][col+row]}</span>`;
    return `<button aria-label="${row}행 ${col}열" aria-pressed="false" data-cell="${n}"></button>`;
  }).join('')}</div><div class="result"><span role="status">0 / 13칸</span><button data-reset>다시 풀기</button></div></div>`;
  if(id==='event')return `<div class="sample"><b>시간을 기준으로 비교하기</b><p>가상 예시입니다. 예상 보상은 실제 당첨 금액이 아닙니다.</p>
  <div class="choices"><button data-sort="value" aria-pressed="true">예상 보상순</button><button data-sort="rate" aria-pressed="false">시간당 보상순</button></div><div id="rows"></div></div>`;
  if(id==='tracks')return `<div class="sample"><b>두 트랙의 예시 기록</b><div class="choices"><button data-track="online" aria-pressed="true">온라인 속 나</button><button data-track="life" aria-pressed="false">현실 속 나</button></div><p id="track" aria-live="polite">밴드 사이트 개발 · 봉투를 열면 사진이 나오는 첫 화면 완성</p></div>`;
  if(id==='desk')return `<div class="sample"><b>같은 그림에서 다른 질문으로</b><p>창가의 책상을 보고 질문을 골라 보세요. 미리 작성한 대화 예시입니다.</p><div class="choices"><button data-ask="start" aria-pressed="true">무엇을 시작할까?</button><button data-ask="wait" aria-pressed="false">무엇을 남겨둘까?</button></div><p id="example" aria-live="polite">펼친 노트가 눈에 띄어요. 오래 미뤄 둔 생각 중 한 줄로 먼저 써 보고 싶은 건 뭔가요?</p></div>`;
  return '';
}

function order(by){
  const rows=[['후기 작성',15,1200],['설문 참여',4,600],['퀴즈',1,300]];
  const value = r => by==='rate'?r[2]*60/r[1]:r[2];
  q('#rows').innerHTML=rows.sort((a,b)=>value(b)-value(a)).map(r=>`<p>${r[0]} · ${r[1]}분 <strong>${value(r).toLocaleString('ko-KR')}원${by==='rate'?'/시간':''}</strong></p>`).join('');
}
function solve(button){
  if(button.hasAttribute('data-reset')){
    display.querySelectorAll('[data-cell]').forEach(b=>b.setAttribute('aria-pressed',false));
  }else button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true');
  const cells=[...display.querySelectorAll('[data-cell][aria-pressed=true]')];
  const solved=cells.length===13&&cells.every(b=>{const n=+b.dataset.cell;return Math.abs(n%6-3)+Math.abs(Math.floor(n/6)-3)<=2;});
  q('.result span').textContent=solved?'완성! 눈 위에 작은 별이 떴어요.':cells.length===13?'가로와 세로 단서를 확인하세요.':cells.length+' / 13칸';
}
const clock = time=>[Math.floor(time/60),Math.floor(time%60)].map(n=>String(n).padStart(2,'0')).join(':');
function loadClip(id,autoplay){
  const v=q('#player');
  v.src=edition.clips[id];
  v.className='';
  v.onloadedmetadata=()=>v.classList.toggle('vertical',v.videoHeight>v.videoWidth);
  v.setAttribute('aria-label',current.title+' '+available(current).find(pair=>pair[0]===id)[1]);
  display.querySelectorAll('[data-clip]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.clip===id));
  v.onerror=()=>{if(v.isConnected&&v.getAttribute('src'))q('#fallback').hidden=false;};
  q('#fallback').hidden=true;
  if(autoplay)v.play().catch(()=>{});
}
function jump(time){
  const v=q('#player');
  const seek=()=>{v.currentTime=time;v.play().catch(()=>{});};
  if(v.readyState)seek();
  else v.addEventListener('loadedmetadata',seek,{once:true});
}
function stop(){
  const v=q('#player');
  if(v){v.ontimeupdate=null;v.pause();v.removeAttribute('src');v.load();}
}
function show(id,autoplay=true){
  const p=id==='show'?reel:pieces.find(p=>p.id===id);
  if(!p)return;
  stop();
  current=p;
  q('.share').hidden=!!p.private;
  q('.share').innerHTML=shareLabel;
  const clips=available(p), isReel=p===reel;
  const options = clips.length>1?`<div class="choices">${clips.map(([key,label])=>`<button data-clip="${key}">${label}</button>`).join('')}</div>`:'';
  const links=(p.links||[]).map(([label,href])=>`<a href="${href}" target="_blank" rel="noopener">${label}${icon('out')}</a>`).join('');
  const playlist=isReel?`<div class="chapters">${chapters.map(([t,label],i)=>`<button data-time="${t}"><span>${clock(t)}</span>${label}</button>`).join('')}</div>`:'';
  q('#kind').textContent=kinds[p.cat]+'　/　'+p.type;
  dialog.classList.toggle('screening',isReel);
  const preview=clips.length?`<video id="player" controls playsinline preload="metadata" poster="assets/${isReel?'rose':id}.webp"></video><p hidden id="fallback">영상을 불러오지 못했습니다. 아래 작품 링크가 있다면 새 창에서 확인해 주세요.</p>`:poster(p,true);
  const items=visible();
  const nav= items.includes(p)&&items.length>1?`<div class="pager"><button data-go="-1">${icon('left')} 이전 작품</button><button data-go="1">다음 작품 ${icon('right')}</button></div>`:'';
  display.innerHTML=`<div class="stage">${preview}</div><div class="info"><h2 id="piece-title">${p.title}</h2>
    ${options}<p class="intro">${p.intro}</p>${p.body?`<p>${p.body}</p>`:''}
    ${playlist}${p.tags?`<div class="tags">${p.tags.map(t=>`<span>${t}</span>`).join('')}</div>`:''}
    ${!clips.length&&p.note?`<p class="note-label">${p.note}</p>`:''}
    ${sample(id)}${links?`<div class="links">${links}</div>`:''}${nav}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  q('#close').focus({preventScroll:true});
  if(id==='event')order('value');
  if(clips.length)loadClip(clips[0][0],autoplay&&(isReel||!!p.time||id==='dad'||id==='chat'));
  if(isReel)q('#player').ontimeupdate=()=>{
    const i=chapters.findLastIndex(([s])=>s<=q('#player').currentTime+0.001);
    display.querySelectorAll('[data-time]').forEach((el,n)=>el.setAttribute('aria-current',n===i));
  };
}
function linkedProject(){
  if(location.hash.startsWith('#work-'))show(location.hash.slice(6),false);
}
window.addEventListener('hashchange',linkedProject);
linkedProject();
dialog.addEventListener('close',()=>{
  stop();display.replaceChildren();current=null;
  if(location.hash.startsWith('#work-'))history.replaceState(null,'',location.href.split('#')[0]);
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(b.id==='close')dialog.close();
  if(d.open)show(d.open);
  if(d.filter){category=d.filter;render();}
  if('clear' in d){category='all';search.value='';render();search.focus();}
  if(d.mode){
    collection.className=d.mode;
    document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
  }
  if(d.clip)loadClip(d.clip,true);
  if(d.time)jump(Number(d.time));
  if(d.go){
    const list=visible(),index=list.indexOf(current);
    show(list[(index+list.length+Number(d.go))%list.length].id);
  }
  if(d.cell||'reset' in d)solve(b);
  if(d.sort||d.track||d.ask)b.parentNode.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
  if(d.sort)order(d.sort);
  if(d.track)q('#track').textContent=d.track==='online'?'밴드 사이트 개발 · 봉투를 열면 사진이 나오는 첫 화면 완성':'밴드 합주 · 다음 공연에서 부를 곡의 순서 정하기';
  if(d.ask)q('#example').textContent=d.ask==='start'?'펼친 노트가 눈에 띄어요. 오래 미뤄 둔 생각 중 한 줄로 먼저 써 보고 싶은 건 뭔가요?':'빛이 드는 창가에 빈자리가 있어요. 지금 계획에서 굳이 채우지 않아도 될 부분은 어디인가요?';
});
