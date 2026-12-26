(() => {
'use strict';
const root=document.getElementById('root');
// config.js defines top-level const values (not window properties).
// Read those bindings directly; expose Supabase only through its CDN global.
if(!window.supabase || typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_KEY === 'undefined' || !SUPABASE_URL || !SUPABASE_KEY){
 root.innerHTML='<div class="loginwrap"><div class="loginbox"><h1>إعدادات الاتصال ناقصة</h1><p>راجع config.js وتأكد من بيانات Supabase.</p></div></div>';return;
}
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const START_DATE='2026-12-04';
let items=[],user=null,active='home',signed=new Map(),poll=null;
const $=(tag,props={},...children)=>{const e=document.createElement(tag);Object.entries(props||{}).forEach(([k,v])=>{if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2).toLowerCase(),v);else if(v!==undefined&&v!==null)e.setAttribute(k,v)});children.flat().forEach(c=>{if(c==null)return;e.append(c instanceof Node?c:document.createTextNode(String(c)))});return e};
const btn=(label,fn,cls='')=>$('button',{type:'button',class:cls,onclick:fn},label);
const fmt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'}):'بدون تاريخ';
const day=()=>new Date().toLocaleDateString('en-CA');
const esc=s=>String(s??'');
const all=(kind)=>items.filter(x=>x.kind===kind);
const memories=()=>items.filter(x=>['memory','meet','story'].includes(x.kind)).sort((a,b)=>(a.day||'').localeCompare(b.day||'')||a.id-b.id);
const filesOf=i=>[...(Array.isArray(i.paths)?i.paths:[]),...(i.path?[i.path]:[])].filter(Boolean);
const isImage=p=>/\.(jpg|jpeg|png|webp|gif)$/i.test(p);
const isVideo=p=>/\.(mp4|mov|webm|m4v)$/i.test(p);
const isAudio=p=>/\.(mp3|m4a|ogg|wav|aac|opus)$/i.test(p);
function toast(t){const n=$('div',{class:'toast',text:t});document.body.append(n);setTimeout(()=>n.remove(),3000)}
function sectionHead(title,sub,action){return $('div',{class:'sectionhead'},$('div',{},$('h2',{text:title}),sub?$('p',{text:sub}):null),action||null)}
function empty(title,desc,action){return $('div',{class:'empty'},$('b',{text:title}),$('div',{text:desc}),action||null)}
function setPage(node){root.replaceChildren(node);window.scrollTo({top:0,behavior:'smooth'})}
let last=()=>home(),view='time',signedAt=Date.now();
const me=()=>{let n=localStorage.getItem('who');if(!n){n=(prompt('اسمك إيه؟ (مرة واحدة على الموبايل ده)')||'').trim();if(n)localStorage.setItem('who',n)}return n||'حد مننا'};
function shell(content){
 const tab=['safe','future','play','music'].includes(active)?'more':active;
 const nav=$('nav',{class:'sidebar'},$('div',{class:'brand'},'OUR WORLD ♡'),...[['الرئيسية','home','⌂'],['حكايتنا','story','♡'],['تفاصيلنا','little','✧'],['بيتنا','house','🏠'],['المزيد','more','☰']].map(([t,k,i])=>$('button',{type:'button',class:'navbtn '+(tab===k?'active':''),onclick:()=>go(k)},$('i',{text:i}),$('span',{text:t}))));
 setPage($('div',{},nav,$('main',{id:'app'},content)));
}
function go(key){active=key;last=()=>go(key);({home,story,little,house,more,safe,future,play,music})[key]()}
function login(message=''){
 const pass=$('input',{type:'password',placeholder:'كلمة المرور',autocomplete:'current-password'});
 const err=$('p',{class:'muted',text:message});
 const form=$('form',{onsubmit:async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;err.textContent='بندخل عالمنا…';const {data,error}=await db.auth.signInWithPassword({email:LOGIN_EMAIL,password:pass.value});b.disabled=false;if(error){err.textContent='تعذر الدخول. راجع كلمة المرور أو إعدادات الاتصال.';return;}user=data.user;await load();enter();}});
 form.append($('div',{class:'symbol',text:'♡'}),$('h1',{text:'Our World'}),$('p',{class:'muted',text:'كل حكاية ليها مكان… وده مكان حكايتنا.'}),pass,btn('ادخل عالمنا  ♡',()=>form.requestSubmit()),err);
 setPage($('div',{class:'loginwrap'},$('div',{class:'loginbox'},form)));
}
async function load(){const {data,error}=await db.from('items').select('*').order('day',{ascending:true,nullsFirst:false}).order('id',{ascending:true});if(error)throw error;items=data||[];await signMedia()}
async function signMedia(){if(Date.now()-signedAt>3000000){signed.clear();signedAt=Date.now()}const paths=[...new Set(items.flatMap(filesOf).filter(p=>!signed.has(p)))];for(let i=0;i<paths.length;i+=80){const chunk=paths.slice(i,i+80);const {data,error}=await db.storage.from('media').createSignedUrls(chunk,3600);if(!error)(data||[]).forEach((x,n)=>{if(x.signedUrl)signed.set(chunk[n],x.signedUrl)});}}
function mediaNode(path,controls=true){const src=signed.get(path);if(!src)return null;let n;if(isVideo(path)){n=$('video',{src,controls,preload:'metadata',class:'media'});}else if(isAudio(path)){n=$('audio',{src,controls,preload:'metadata',class:'media'});}else n=$('img',{src,loading:'lazy',class:'media',alt:'صورة من ذكرياتنا'});return n}
function firstPhoto(i){return filesOf(i).find(isImage)}
function memoryCard(i){const img=firstPhoto(i),n=$('article',{class:'memory',onclick:()=>detail(i)});if(img&&signed.has(img))n.append($('img',{src:signed.get(img),loading:'lazy',alt:i.title||'ذكرى'}));const c=filesOf(i).filter(isImage).length;if(c>1)n.append($('span',{class:'count',text:'📷 '+c}));n.append($('div',{class:'meta'},$('h3',{text:i.title||'ذكرى'}),$('p',{text:[fmt(i.day),i.place].filter(Boolean).join(' • ')})));return n}
function stat(n,label){return $('div',{class:'stat'},$('strong',{text:String(n)}),$('span',{text:label}))}
const since=d=>Math.max(0,Math.round((new Date(day())-new Date(d))/86400000));
const nextYearly=d=>{const t=day(),x=t.slice(0,4)+d.slice(4);return x>=t?x:(+t.slice(0,4)+1)+d.slice(4)};
const HER_BDAY='2027-04-15';
const photoList=()=>memories().flatMap(m=>filesOf(m).filter(p=>isImage(p)&&signed.has(p)).map(p=>({p,m})));
const ringItem=()=>all('ring').sort((a,b)=>b.id-a.id)[0];
function shown(){const every=photoList(),chosen=(ringItem()?filesOf(ringItem()):[]).map(p=>every.find(x=>x.p===p)).filter(Boolean);
 const list=chosen.length?chosen:memories().map(m=>every.find(x=>x.m===m)).filter(Boolean).slice(-8);return list}
function ring(){const list=shown();if(!list.length)return null;
 const n=list.length,r=n<3?0:Math.round(75/Math.tan(Math.PI/n))+20;
 const wheel=$('div',{class:'ring'},...list.slice(0,n<3?1:n).map((x,k)=>$('img',{src:signed.get(x.p),alt:x.m.title||'',style:`transform:rotateY(${k*360/n}deg) translateZ(${r}px)`,onclick:()=>{if(!dragged)detail(x.m)}})));
 const stage=$('div',{class:'stage'},wheel);wheel.dataset.r=r;if(n>2)spin(stage,wheel);return stage}
let dragged=false;
function spin(stage,wheel){let a=0,v=0,x=null,start=0,seen=false;const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 stage.addEventListener('pointerdown',e=>{x=start=e.clientX;v=0;dragged=false});
 stage.addEventListener('pointermove',e=>{if(x===null)return;v=(e.clientX-x)*.5;a+=v;x=e.clientX;if(Math.abs(x-start)>8)dragged=true});
 for(const t of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(t,()=>x=null);
 const tick=()=>{if(stage.isConnected)seen=true;else if(seen)return;if(x===null){v*=.93;a+=v+(calm?0:.25)}wheel.style.transform=`translateZ(-${parseFloat(wheel.dataset.r)}px) rotateY(${a}deg)`;requestAnimationFrame(tick)};requestAnimationFrame(tick)}
function pickRing(){last=()=>pickRing();const every=photoList();let sel=shown().map(x=>x.p);
 const count=$('p',{class:'muted'}),cells=every.map(x=>$('button',{type:'button',class:'pick',onclick:()=>{if(sel.includes(x.p))sel=sel.filter(p=>p!==x.p);else if(sel.length<10)sel.push(x.p);else return toast('آخرك 10 صور');draw()}},$('img',{src:signed.get(x.p),alt:'',loading:'lazy'}),$('b',{})));
 const draw=()=>{count.textContent=sel.length?'اخترت '+sel.length+' من 10':'من غير اختيار: بيعرض أغلفة آخر الذكريات';cells.forEach((c,k)=>{const i=sel.indexOf(every[k].p);c.classList.toggle('on',i>=0);c.querySelector('b').textContent=i>=0?i+1:''})};
 const save=btn('احفظ',async()=>{save.disabled=true;try{const old=ringItem();if(old){const {error}=await db.from('items').update({paths:sel}).eq('id',old.id);if(error)throw error}else await insertItem({kind:'ring',title:'ring',paths:sel});await load();go('home')}catch(e){save.disabled=false;toast(e.message)}});
 shell($('div',{},$('h1',{text:'صور الدوّارة'}),count,$('div',{class:'actions'},save,btn('امسح الاختيار',()=>{sel=[];draw()},'subtle'),btn('رجوع',()=>go('more'),'subtle')),every.length?$('div',{class:'picks'},...cells):empty('مفيش صور لسه','ضيفوا ذكرى بصور.')));draw()}
function season(){const d=day().slice(5),b=(all('bday').sort((a,b)=>b.id-a.id)[0]?.day||HER_BDAY).slice(5);
 if(d===b)return['bday','كل سنة وإنتي طيبة يا بنوتي 🤎',['🎂','🎈','🤎']];
 if(d==='12-04')return['love','النهارده يومنا 🤎 11:11',['♥','💍','🤎']];
 if(d==='09-25')return['love','25 سبتمبر 🤎',['♥','✨','🤎']];
 if(d==='02-14')return['love','Happy Valentine’s 🤎',['♥','🌹','💌']];
 if(d>='12-20'||d<='01-07')return['xmas','كريسماس سعيد علينا 🎄',['❄','🎄','✨']];
 return['','عالمنا الصغير… مليان حكايات لسه بتتكتب.',['♥','♡','🤎']]}
const themeSetting=()=>all('setting').filter(x=>x.title==='themeOff').sort((a,b)=>b.id-a.id)[0];
const themeOff=()=>themeSetting()?.body==='1';
async function toggleTheme(){const old=themeSetting(),body=themeOff()?'0':'1';try{if(old){const {error}=await db.from('items').update({body}).eq('id',old.id);if(error)throw error}else await insertItem({kind:'setting',title:'themeOff',body});await load();applySeason();more()}catch(e){toast(e.message)}}
function applySeason(){const [name,line,icons]=themeOff()?['','عالمنا الصغير… مليان حكايات لسه بتتكتب.',['♥','♡','🤎']]:season();document.body.dataset.season=name;[...hearts.children].forEach((h,k)=>h.textContent=icons[k%3]);return line}
const bdayToday=()=>(all('bday').sort((a,b)=>b.id-a.id)[0]?.day||HER_BDAY).slice(5)===day().slice(5);
const bdayMsg=()=>all('bdaymsg').sort((a,b)=>b.id-a.id)[0];
function autoParty(){const k='party-'+day();if(bdayToday()&&!localStorage.getItem(k)&&!document.querySelector('.party')&&document.querySelector('.sidebar')){localStorage.setItem(k,'1');showParty()}}
setInterval(autoParty,15000);
function showParty(){const msg=bdayMsg(),box=$('div',{class:'party'});let left=3;
 const reveal=$('div',{class:'reveal',hidden:''},$('p',{text:msg?.body||'كل سنة وإنتي منورة دنيتي 🤎'}),$('div',{class:'shots'},...photoList().slice(-3).map(x=>$('img',{src:signed.get(x.p),alt:''}))),btn('ادخلي عالمنا 🤎',()=>box.remove()));
 const hint=$('small',{text:'اتمني أمنية… ودوسي على الشمع تطفيه'});
 const candle=()=>$('button',{type:'button',class:'candle','aria-label':'طفي الشمعة',onclick:e=>{const c=e.currentTarget;if(c.classList.contains('out'))return;c.classList.add('out');if(--left===0){reveal.hidden=false;hint.hidden=true;box.classList.add('lit')}}});
 const confetti=Array.from({length:70},(_,n)=>$('i',{style:`left:${(n*29)%100}%;background:${['#eeddc6','#a8775a','#cfaee6','#ffd9a0','#e58aa8'][n%5]};animation-delay:-${(n%23)*.3}s;animation-duration:${3+n%5}s`}));
 box.append(...confetti,btn('✕',()=>box.remove(),'x subtle'),$('h1',{text:'كل سنة وإنتي طيبة يا بنوتي 🎂'}),$('div',{class:'cake'},$('div',{class:'candles'},candle(),candle(),candle()),$('div',{class:'layer'}),$('div',{class:'layer big'})),hint,reveal);document.body.append(box)}
function home(){
 const ms=memories(),days=Math.max(0,Math.floor((Date.now()-new Date(START_DATE+'T00:00:00+02:00'))/86400000));
 const hero=$('section',{class:'hero'},$('h1',{text:'Our World ♡'}),$('p',{text:applySeason()}));
 const cover=ms.slice().reverse().find(i=>firstPhoto(i));if(cover&&signed.get(firstPhoto(cover)))hero.style.backgroundImage=`linear-gradient(90deg,#17121feF,#17121f88 70%,#17121f44),url("${signed.get(firstPhoto(cover))}")`;
 const stats=$('div',{class:'statrow'},stat(days,'يوم من 4 ديسمبر'),stat(since('2026-09-25'),'يوم من 25 سبتمبر'),stat(ms.length,'ذكرى محفوظة'),stat(all('chat').length,'رسالة بينا'));
 const recent=ms.slice(-3).reverse();
 const next=nextMeet();
 const bd=all('bday').sort((a,b)=>b.id-a.id)[0];
 const party=$('article',{class:'panel meet'},$('span',{class:'pill',text:'عيد ميلاد بنوتي 🤎'}),$('h2',{text:until(nextYearly(bd?.day||HER_BDAY))}));
 const meet=$('article',{class:'panel meet'},$('span',{class:'pill',text:'المقابلة الجاية'}),
  $('h2',{text:next?next.title:'لسه محددناش'}),
  $('p',{text:next?[next.day?fmt(next.day):'الميعاد لسه محددتش',next.place||'المكان لسه محددتش',next.day?until(next.day):''].filter(Boolean).join(' • '):'ضيفوها من المزيد.'}));
 const stage=ring();
 setTimeout(autoParty,400);
 const secret=location.hash==='#surprise'?$('article',{class:'panel meet'},$('h3',{text:'تجهيز المفاجأة 🤫'}),$('div',{class:'actions'},btn('اكتب رسالة الحفلة',()=>newItem('bdaymsg','رسالة عيد الميلاد',bdayMsg()||{title:'رسالة عيد الميلاد'})),btn('جرّب الحفلة',showParty,'subtle'))):null;
 shell($('div',{},secret,hero,stage,stats,party,meet,sectionHead('آخر الذكريات',''),recent.length?$('div',{class:'strip'},...ms.slice(-8).reverse().map(memoryCard)):empty('لسه أول صفحة','ضيفوا أول ذكرى.',btn('ضيف ذكرى',()=>newItem('memory')))));
}
const player=new Audio();
const mute=btn('🔊',()=>{player.paused?player.play().catch(()=>toast('الأغنية مش راضية تشتغل')):player.pause()},'mute');mute.hidden=true;document.body.append(mute);
player.onplay=()=>mute.textContent='🔊';player.onpause=()=>mute.textContent='🔇';
const hearts=$('div',{class:'hearts','aria-hidden':'true'},...Array.from({length:16},(_,n)=>$('span',{text:['♥','♡','💜'][n%3],style:`left:${(n*37)%100}%;font-size:${12+(n*7)%22}px;animation-duration:${9+n%7}s;animation-delay:-${(n*13)%15}s`})));document.body.append(hearts);
const orderItem=()=>all('setting').filter(x=>x.title==='playlist').sort((a,b)=>b.id-a.id)[0];
const tracks=()=>{let o=[];try{o=JSON.parse(orderItem()?.body||'[]')}catch{}return all('theme').filter(t=>signed.get(filesOf(t)[0])).sort((a,b)=>o.indexOf(a.id)-o.indexOf(b.id)||b.id-a.id)};
let ordering=false;
async function moveSong(from,to){const ids=tracks().map(t=>t.id);if(ordering||to<0||to>=ids.length)return;ordering=true;ids.splice(to,0,...ids.splice(from,1));
 try{const old=orderItem(),body=JSON.stringify(ids);if(old){const {error}=await db.from('items').update({body}).eq('id',old.id);if(error)throw error}else await insertItem({kind:'setting',title:'playlist',body});await load();music()}catch(e){toast(e.message)}finally{ordering=false}}
let current=null;
const load1=t=>{current=t.id;player.src=signed.get(filesOf(t)[0])};
const playTrack=t=>{load1(t);mute.hidden=false;player.play().catch(()=>toast('الأغنية مش راضية تشتغل'))};
player.onended=()=>{const l=tracks();if(l.length){playTrack(l[(l.findIndex(t=>t.id===current)+1)%l.length]);if(active==='music')music()}};
function enter(){const first=tracks()[0];if(!first)return home();load1(first);
 setPage($('div',{class:'loginwrap'},$('div',{class:'loginbox gate'},$('h1',{text:'Our World'}),btn('افتح عالمنا ♡',()=>{player.play().catch(()=>{});mute.hidden=false;home()}))))}
async function addSongs(files){for(const f of files){const ext=(f.name.split('.').pop()||'').toLowerCase();if(!isAudio('a.'+ext)){toast('اختار mp3 أو m4a');continue}toast('بنرفع '+f.name);
 const path=crypto.randomUUID()+'.'+ext;const {error}=await db.storage.from('media').upload(path,f,{contentType:f.type||undefined});if(error){toast(error.message);continue}
 try{await insertItem({kind:'theme',title:f.name.replace(/\.[^.]+$/,''),body:me(),paths:[path]})}catch{await db.storage.from('media').remove([path])}}music()}
async function removeSong(t){if(!confirm('تمسح الأغنية؟'))return;const {error}=await db.from('items').delete().eq('id',t.id);if(error)return toast(error.message);await db.storage.from('media').remove(filesOf(t));if(current===t.id){player.pause();player.removeAttribute('src');mute.hidden=true}await load();music()}
function music(){last=()=>music();const l=tracks(),links=all('song');
 const pick=$('input',{type:'file',accept:'audio/*',multiple:'',hidden:'',onchange:e=>addSongs([...e.target.files])});
 shell($('div',{},$('h1',{text:'أغانينا'}),btn('＋ ضيف أغنية',()=>pick.click()),pick,
  l.length?$('div',{},...l.map((t,n)=>$('article',{class:'panel track'+(t.id===current?' on':'')},$('div',{},$('b',{text:(n+1)+'. '+t.title}),$('small',{text:t.body?' • ضافها '+t.body:''})),$('div',{class:'actions'},btn('▶ شغّل',()=>{playTrack(t);music()}),n?btn('↑',()=>moveSong(n,n-1),'subtle'):null,n<l.length-1?btn('↓',()=>moveSong(n,n+1),'subtle'):null,n?btn('خليها الأولى',()=>moveSong(n,0),'subtle'):null,btn('حذف',()=>removeSong(t),'danger'))))):empty('البلاي ليست فاضية','كل واحد يضيف أغنية.'),
  links.length?sectionHead('أغاني باللينك',''):null,links.length?$('div',{class:'grid list'},...links.map(memoryCard)):null))}
const nextMeet=()=>{const m=all('meetup');return m.filter(x=>x.day&&x.day>=day()).sort((a,b)=>a.day.localeCompare(b.day))[0]||m.find(x=>!x.day)};
const until=d=>{const n=Math.round((new Date(d)-new Date(day()))/86400000);return n===0?'النهارده ♡':n===1?'بكرة ♡':'فاضل '+n+' يوم'};
function ics(i){const d=i.day.replace(/-/g,''),t=v=>String(v||'').replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//OurWorld//AR','BEGIN:VEVENT','UID:meet-'+i.id+'@ourworld','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;VALUE=DATE:'+d,'SUMMARY:'+t(i.title),'LOCATION:'+t(i.place),'BEGIN:VALARM','TRIGGER:-PT12H','ACTION:DISPLAY','DESCRIPTION:'+t(i.title),'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const a=$('a',{href:URL.createObjectURL(new Blob([txt],{type:'text/calendar'})),download:'meet.ics'});document.body.append(a);a.click();a.remove()}
function story(){
 const search=$('input',{type:'search',placeholder:'ابحث بالعنوان أو المكان…'}),list=$('div',{});
 const draw=()=>{const q=search.value.toLowerCase(),arr=memories().filter(i=>[i.title,i.body,i.place,i.day].join(' ').toLowerCase().includes(q)).filter(i=>view!=='photo'||filesOf(i).some(isImage)).reverse();
  list.className=view==='photo'?'masonry':'timeline';
  list.replaceChildren(...(!arr.length?[empty('مفيش حاجة هنا لسه','ضيفوا ذكرى.')]:view==='photo'?arr.map(memoryCard):arr.map(i=>$('article',{class:'event',onclick:()=>detail(i)},$('time',{text:fmt(i.day)+(i.day&&i.day<START_DATE?' • قبلنا':'')}),$('h3',{text:i.title}),$('p',{text:[i.place,i.body].filter(Boolean).join(' • ')})))))};
 search.addEventListener('input',draw);draw();
 shell($('div',{},$('h1',{text:'حكايتنا'}),$('div',{class:'toolbar'},btn('بالتاريخ',()=>{view='time';story()},view==='time'?'':'subtle'),btn('صور',()=>{view='photo';story()},view==='photo'?'':'subtle'),btn('كتاب',()=>book(0),'subtle'),btn('＋ ذكرى',()=>newItem('memory'))),search,list));
}
let bkAll=true,bkScope='all';
function bookPhotos(){const out=[];for(const m of [...memories()].sort((a,b)=>String(a.day).localeCompare(String(b.day)))){
 const [t,v]=[bkScope[0],bkScope.slice(2)],d=String(m.day||'');
 if(bkScope!=='all'&&!(t==='y'||t==='m'||t==='d'?d.startsWith(v):String(m.id)===v))continue;
 const ph=filesOf(m).filter(p=>isImage(p)&&signed.has(p));for(const p of bkAll?ph:ph.slice(0,1))out.push({p,m})}return out}
function book(start){const photos=bookPhotos(),total=photos.length+2;let n=Math.max(0,Math.min(start,total-1)),busy=false,x0=null,swiped=false;last=()=>book(n);
 const days=[...new Set(memories().map(m=>m.day).filter(Boolean))].sort().reverse();
 const month=v=>new Date(v+'-01T12:00').toLocaleDateString('ar-EG',{month:'long',year:'numeric'});
 const opt=(v,t)=>$('option',{value:v,text:t}),group=(label,o)=>$('optgroup',{label},...o);
 const sel=$('select',{},opt('all','كل الذكريات'),group('سنة',[...new Set(days.map(d=>d.slice(0,4)))].map(v=>opt('y:'+v,v))),group('شهر',[...new Set(days.map(d=>d.slice(0,7)))].map(v=>opt('m:'+v,month(v)))),group('يوم',days.map(v=>opt('d:'+v,fmt(v)))),group('ذكرى',memories().map(m=>opt('i:'+m.id,m.title))));
 sel.value=bkScope;sel.addEventListener('change',()=>{bkScope=sel.value;book(0)});
 const mode=(t,v)=>btn(t,()=>{bkAll=v;book(0)},bkAll===v?'':'subtle');
 const page=k=>{if(k===0)return $('div',{class:'leaf cover'},photos[0]?$('img',{src:signed.get(photos[0].p),alt:''}):null,$('div',{class:'title'},$('h2',{text:'ألبومنا'}),$('small',{text:sel.selectedOptions[0]?.textContent||''})));
  if(k===total-1)return $('div',{class:'leaf cover end'},$('div',{class:'title'},$('h2',{text:'ولسه الحكاية مكملة'}),$('small',{text:'Our World 🤎'})));
  const {p,m}=photos[k-1];return $('div',{class:'leaf'},$('div',{class:'mount'},$('img',{src:signed.get(p),alt:m.title||'',onclick:()=>{if(!swiped)detail(m)}})),$('div',{class:'cap'},$('b',{text:m.title||''}),$('small',{text:m.day?fmt(m.day):''})),$('span',{class:'num',text:String(k)}))};
 const box=$('div',{class:'book'}),count=$('small',{class:'muted'}),draw=()=>{box.replaceChildren(page(n));count.textContent=n&&n<total-1?n+' من '+photos.length:''};
 const turn=step=>{const to=n+step;if(busy||to<0||to>=total)return;const under=page(step>0?to:n),top=page(step>0?n:to);top.classList.add('turning');box.replaceChildren(under,top);n=to;
  if(!top.animate)return draw();busy=true;const f=[{transform:'rotateY(0deg)',filter:'brightness(1)'},{transform:'rotateY(100deg)',filter:'brightness(.6)'}];
  top.animate(step>0?f:f.reverse(),{duration:600,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>{busy=false;draw()}};
 box.addEventListener('pointerdown',e=>{x0=e.clientX;swiped=false});box.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>40){swiped=true;turn(d>0?1:-1)}});
 draw();shell($('div',{class:'album-page'},$('div',{class:'actions'},mode('كل الصور',true),mode('الأغلفة بس',false)),sel,photos.length?box:empty('مفيش صور في الاختيار ده','اختاروا حاجة تانية.'),count,$('div',{class:'actions'},btn('السابقة',()=>turn(-1),'subtle'),btn('التالية',()=>turn(1)),btn('رجوع',()=>go('story'),'subtle'))))}
function detail(i){
 const body=$('p',{class:'story',text:i.body||'لسه بنضيف تفاصيل الذكرى دي.'}),gallery=$('div',{class:'media-grid'});
 filesOf(i).filter(p=>!isImage(p)).forEach(p=>{const n=mediaNode(p);if(n)gallery.append(n)});
 const photos=filesOf(i).filter(p=>isImage(p)&&signed.has(p));
 const shot=(p,n,cls)=>$('img',{class:cls,src:signed.get(p),alt:i.title||'',loading:'lazy',onclick:()=>viewer(i,photos,n)});
 const add=$('input',{type:'file',accept:'image/*,video/*',multiple:'',hidden:'',onchange:e=>addToDay(i,[...e.target.files])});
 const album=$('div',{class:'album'},photos[0]?shot(photos[0],0,'main'):null,$('div',{class:'thumbs'},...photos.slice(1).map((p,n)=>shot(p,n+1,''))),btn('＋ ضيف صور لليوم ده',()=>add.click(),'subtle'),add);
 const notes=items.filter(x=>x.kind==='note'&&String(x.parent)===String(i.id));
 const comment=$('textarea',{placeholder:'اكتب تعليق أو تفصيلة عايز تفضل محفوظة…'});
 const content=$('div',{class:'detail'},$('div',{class:'detailhead'},$('span',{class:'pill',text:fmt(i.day)}),$('h1',{text:i.title}),$('p',{class:'muted',text:i.place||''}),body),album,gallery,...(String(i.body||'').match(/https?:\/\/\S+/g)||[]).map(u=>$('a',{href:u,target:'_blank',rel:'noopener',text:'افتح اللينك'})),sectionHead('تفاصيل صغيرة','تعليقاتنا على الذكرى.'),...notes.map(x=>$('article',{class:'panel'},$('b',{text:x.title||'تعليق'}),$('p',{text:x.body}))),comment,btn('احفظ التعليق',async()=>{if(!comment.value.trim())return;await insertItem({kind:'note',title:me(),body:comment.value,parent:i.id});detail(items.find(x=>x.id===i.id)||i)}),$('div',{class:'actions'},btn('تعديل الذكرى',()=>newItem(i.kind,'تعديل الذكرى',i)),btn('حذف الذكرى',()=>deleteItem(i),'danger'),btn('رجوع',()=>last(),'subtle')));
 shell(content);
}
const reopen=async id=>{await load();const x=items.find(y=>y.id===id);x?detail(x):last()};
async function savePaths(i,paths){const {error}=await db.from('items').update({paths,path:null}).eq('id',i.id);if(error)throw error}
async function addToDay(i,files){if(!files.length)return;const up=[];try{for(const [n,f] of files.entries()){toast('بنرفع '+(n+1)+' من '+files.length);const blob=await optimize(f);const ext=blob.type==='image/jpeg'?'jpg':(f.name.split('.').pop()||'bin').toLowerCase();const path=crypto.randomUUID()+'.'+ext;const {error}=await db.storage.from('media').upload(path,blob,{contentType:blob.type||undefined});if(error)throw error;up.push(path)}
 await savePaths(i,[...filesOf(i),...up]);await reopen(i.id)}catch(e){if(up.length)await db.storage.from('media').remove(up);toast('الرفع ماكملش: '+e.message)}}
function viewer(i,photos,n){const img=$('img',{alt:''}),count=$('span',{});const show=k=>{n=(k+photos.length)%photos.length;img.src=signed.get(photos[n]);count.textContent=(n+1)+' / '+photos.length};
 const box=$('div',{class:'viewer'});const close=()=>box.remove();
 const change=async(paths,gone)=>{try{await savePaths(i,paths);if(gone)await db.storage.from('media').remove([gone]);close();await reopen(i.id)}catch(e){toast(e.message)}};
 let x0=null;img.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});img.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>40)show(n+(d>0?1:-1))});
 box.append($('div',{class:'vbar'},btn('✕',close),count),img,$('div',{class:'vbar'},btn('›',()=>show(n-1)),btn('خليها الرئيسية',()=>change([photos[n],...filesOf(i).filter(p=>p!==photos[n])])),btn('امسح',()=>{if(confirm('تمسح الصورة دي؟'))change(filesOf(i).filter(p=>p!==photos[n]),photos[n])},'danger'),btn('‹',()=>show(n+1))));document.body.append(box);show(n)}
async function newItem(kind='memory',label='ذكرى جديدة',existing=null){
 const title=$('input',{placeholder:HINTS[kind]?.[0]||'العنوان',required:true,value:existing?.title||''}),date=$('input',{type:'date',value:existing?.day||''}),place=$('input',{placeholder:'المكان (اختياري)',value:existing?.place||''}),body=$('textarea',{placeholder:HINTS[kind]?.[1]||'احكي…',value:existing?.body||''}),files=$('input',{type:'file',multiple:true,accept:'image/*,video/*,audio/*'}),status=$('p',{class:'muted'}),save=$('button',{type:'submit',text:existing?.id?'احفظ التعديلات':'احفظ ♡'});
 const form=$('form',{class:'panel',onsubmit:async e=>{e.preventDefault();save.disabled=true;status.textContent='بنحفظ الذكرى…';let uploaded=[];try{const paths=existing?filesOf(existing):[];for(const f of files.files){const blob=await optimize(f);const ext=f.type.startsWith('image/')?'jpg':(f.name.split('.').pop()||'bin');const path=crypto.randomUUID()+'.'+ext;const {error}=await db.storage.from('media').upload(path,blob,{contentType:f.type||undefined,upsert:false});if(error)throw error;uploaded.push(path);paths.push(path);}
 const payload={kind,title:title.value.trim(),body:body.value,day:date.value||null,place:place.value,paths};if(existing?.id){const {error}=await db.from('items').update(payload).eq('id',existing.id);if(error)throw error;}else{const {error}=await db.from('items').insert(payload);if(error)throw error;}await load();toast('اتحفظت ♡');last();
 }catch(err){if(uploaded.length)await db.storage.from('media').remove(uploaded);status.textContent='الحفظ ماكملش: '+err.message;save.disabled=false;}}});
 form.append($('h2',{text:label}),$('label',{},'العنوان',title),$('div',{class:'formgrid'},$('label',{},'التاريخ',date),$('label',{},'المكان',place)),$('label',{},'الحكاية',body),$('label',{},'صور / فيديو / تسجيل صوتي',files),status,save);
 shell($('div',{},$('h1',{text:existing?'تعديل الذكرى':'ضيف حاجة لعالمنا'}),form));
}
async function optimize(file){if(!file.type.startsWith('image/'))return file;try{const img=await createImageBitmap(file),r=Math.min(1,1800/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('تعذر ضغط الصورة')),'image/jpeg',.84));}catch{return file}}
async function insertItem(payload){const {error}=await db.from('items').insert(payload);if(error){toast(error.message);throw error;}await load();toast('اتحفظت ♡')}
async function deleteItem(i){if(!confirm('متأكد إنك عايز تمسح الذكرى دي وملفاتها؟'))return;const paths=filesOf(i);const {error}=await db.from('items').delete().eq('id',i.id);if(error){toast(error.message);return;}if(paths.length)await db.storage.from('media').remove(paths);await load();last()}
const rooms={
 safe:[['محتاجك',['need']],['خليني أفهمك وتفهمني',['explain','understand']],['أنا آسف',['sorry']],['اتفاقاتنا',['agreement']]],
 little:[['حاجات بتضحكنا وإفيهاتنا',['funny']],['أسامي الدلع',['nickname']],['تواريخ مهمة',['date']],['مفضلاتنا',['favorite']],['بيفرحنا',['happy']],['بيزعلنا',['upset']],['لغة الحب',['love_language']],['أسباب بحبك',['reason']],['جوابات افتحي لما…',['letter']],['مفاجآت',['surprise']]],
 house:[['مطبخنا وأكلاتنا',['kitchen']],['سينما بيتنا',['cinema']],['بيت الأحلام',['dream_home']]],
 future:[['أهدافنا و Bucket List',['goal','bucket']],['أماكن نفسنا نزورها',['places']],['كبسولة الزمن',['capsule']]]
};
const HINTS={meetup:['اسم المقابلة','هنعمل إيه؟'],kitchen:['اسم الأكلة','هنعملها إزاي سوا؟ مين يعمل إيه؟ وهنقول إيه؟'],cinema:['اسم الفيلم','هنتفرج إزاي وهنعمل إيه؟'],nickname:['اسم الدلع','لمين وجه منين؟'],funny:['الإفيه','قصته إيه؟'],date:['المناسبة','ليه مهمة؟'],favorite:['الحاجة المفضلة (أكلة، لون…)','بتاعة مين وليه؟'],song:['اسم الأغنية','المطرب ولينك الأغنية'],love_language:['لغة حب مين','إيه اللي بيوصلك الحب؟']};
const tiles=list=>$('div',{class:'grid'},...list.map(([t,k])=>$('article',{class:'card',onclick:()=>listKind(k,t)},$('h3',{text:t}),$('p',{text:items.filter(x=>k.includes(x.kind)).length+' محفوظين'}))));
function little(){shell($('div',{},$('h1',{text:'تفاصيلنا'}),tiles(rooms.little)))}
function house(){shell($('div',{},$('h1',{text:'بيتنا'}),tiles(rooms.house)))}
function more(){const m=nextMeet(),bd=all('bday').sort((a,b)=>b.id-a.id)[0];
 const row=(t,sub,...b)=>$('article',{class:'panel'},$('h3',{text:t}),$('p',{class:'muted',text:sub}),$('div',{class:'actions'},...b));
 const dates=$('div',{},sectionHead('التواريخ',''),
  row('المقابلة الجاية',m?m.title+' • '+(m.day?fmt(m.day):'الميعاد لسه محددتش'):'لسه محددناش',m?btn('عدّل',()=>newItem('meetup','المقابلة',m)):null,btn('＋ مقابلة جديدة',()=>newItem('meetup','مقابلة جديدة')),m?.day?btn('تنبيه في التقويم',()=>ics(m),'subtle'):null),
  row('عيد ميلاد بنوتي',fmt(bd?.day||HER_BDAY),btn('عدّل التاريخ',()=>newItem('bday','عيد ميلاد بنوتي',bd||{title:'عيد ميلاد بنوتي',day:HER_BDAY}),'subtle')));
 shell($('div',{},$('h1',{text:'المزيد'}),$('div',{class:'grid'},...[['أغانينا 🎵','music'],['مكاننا الآمن','safe'],['مستقبلنا','future'],['نلعب سوا','play']].map(([t,k])=>$('article',{class:'card',onclick:()=>go(k)},$('h3',{text:t})))),dates,sectionHead('شكل الرئيسية',''),btn('اختار صور الدوّارة',pickRing),btn(themeOff()?'ثيم المناسبات: مقفول':'ثيم المناسبات: شغال',toggleTheme,'subtle'),btn('خروج',logout,'danger')))}
function listKind(k,title){last=()=>listKind(k,title);const arr=items.filter(x=>k.includes(x.kind));
 shell($('div',{},$('h1',{text:title}),btn('＋ إضافة',()=>newItem(k[0],title)),arr.length?$('div',{class:'grid list'},...arr.map(i=>{const c=memoryCard(i);if(i.body)c.querySelector('.meta').append($('p',{class:'snip',text:i.body}));return c})):empty('المكان لسه فاضي','اكتبوا أول تفصيلة.')))}
function safe(){const name=me();const log=$('div',{class:'chatlog'},...all('chat').sort((a,b)=>a.id-b.id).slice(-100).map(x=>$('div',{class:'bubble '+(x.author===name?'mine':'')},$('small',{text:!x.author||x.author.includes('@')?'من عالمنا':x.author}),x.body)));
 const input=$('textarea',{placeholder:'اتكلم براحتك…'});const send=btn('ابعت ♡',async()=>{if(!input.value.trim())return;send.disabled=true;try{await insertItem({kind:'chat',title:'message',body:input.value.trim(),author:name});safe()}finally{send.disabled=false}});
 shell($('div',{},$('h1',{text:'مكاننا الآمن'}),$('p',{class:'muted',text:'اسمع عشان تفهم، مش عشان ترد.'}),tiles(rooms.safe),sectionHead('الشات',''),log,$('div',{class:'panel'},input,send,btn('حدّث',async()=>{await load();safe()},'subtle'))));log.scrollTop=log.scrollHeight}
function future(){shell($('div',{},$('h1',{text:'مستقبلنا'}),tiles(rooms.future)))}
function play(){let out=$('article',{class:'panel'},$('h2',{text:'اختاروا لعبة'}),$('p',{class:'muted',text:'ضحك وأسئلة وذكريات… من غير نقاط ولا خناقات.'}));const questions=['إيه أول حاجة خلتك تاخد بالك مني؟','مين فينا بيصالح التاني أسرع؟','لو عندنا يوم كامل فاضي نعمل إيه؟','إيه ذكرى نفسك نعيدها؟','إيه أكتر عادة لطيفة فيا؟'];const rather=['سهرة هادية في البيت ولا خروجة مفاجأة؟','رسالة طويلة ولا مكالمة؟','سفرية بحر ولا مكان جبلي؟','نطبخ سوا ولا نطلب أكل؟'];const dares=['قول 3 حاجات بتحبها في التاني.','احكي ذكرى بتضحكك كل ما تفتكرها.','اختار أغنية وقل ليه اخترتها.','اعملوا صورة جديدة بنفس وضع صورة قديمة.'];const pick=a=>a[Math.floor(Math.random()*a.length)];const set=t=>out.replaceChildren($('span',{class:'pill',text:'YOUR TURN'}),$('h2',{text:t}),$('p',{text:'جاوبوا بصراحة وبحب ♡'}));shell($('div',{},$('h1',{text:'Play Together'}),out,$('div',{class:'grid two'},...[[ 'سؤال عشوائي',()=>set(pick(questions))],['تختار إيه؟',()=>set(pick(rather))],['صراحة أو جرأة',()=>set(pick(dares))],['مين فاكر؟',()=>{const m=memories().filter(x=>x.day);set(m.length?`فاكرين يوم «${pick(m).title}» كان تاريخه إيه؟`:'ضيفوا ذكريات بتاريخ الأول.') }],['عجلة الخروجات',()=>set(pick(['قهوة سوا ☕','فيلم وPopcorn 🎬','تمشية طويلة 🌙','نجرب أكلة جديدة 🍝','يوم تصوير 📸']))]].map(([t,f])=>$('article',{class:'card',onclick:f},$('div',{class:'emoji',text:'✦'}),$('h3',{text:t}),$('p',{text:'اضغط عشان تبدأ الجولة.'}))))))}
async function logout(){if(poll)clearInterval(poll);player.pause();player.removeAttribute('src');mute.hidden=true;await db.auth.signOut();user=null;items=[];signed.clear();login()}
async function boot(){try{const {data}=await db.auth.getSession();if(data.session){user=data.session.user;await load();enter();}else login();}catch(e){login('تعذر تحميل البيانات: '+e.message)}}
db.auth.onAuthStateChange(async(event,session)=>{if(event==='SIGNED_OUT'){user=null;login()}});
boot();
})();
