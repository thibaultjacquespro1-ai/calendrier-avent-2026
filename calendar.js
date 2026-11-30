import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const $ = (s) => document.querySelector(s);
const modal = $('#surprise-modal');
let supabase = null;
let doors = [];
let lastFocus = null;

function showNotice(message) {
  const node = $('#notice'); node.textContent = message; node.classList.add('show');
  clearTimeout(showNotice.timer); showNotice.timer = setTimeout(() => node.classList.remove('show'), 3300);
}
function unlockedCount(serverNow) {
  const parisDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(serverNow));
  if (parisDate < '2026-12-01') return 0;
  if (parisDate > '2026-12-24') return 24;
  return Number(parisDate.slice(-2));
}
function lockedClick(n,button,count){button.classList.remove('shake');void button.offsetWidth;button.classList.add('shake');showNotice(count===0?'Le calendrier commencera le 1er décembre 🎅':`Doucement ! Il va falloir patienter jusqu'au ${n} décembre 🎅`);}
function renderDoors(count) {
  const desktop = $('#desktop-doors'), mobile = $('#mobile-doors');
  desktop.innerHTML = ''; mobile.innerHTML = '';
  const spots = [
    [8.7,5.8,11.6,19.5], [24.7,6.5,11.0,17.5], [38.4,5.2,10.4,18.5], [51.9,5.3,12.6,19.2], [66.6,7.5,11.6,17.5], [81.4,5.2,9.8,19.2],
    [6.4,26.4,10.8,18.5], [17.1,28.3,15.0,18.7], [36.5,25.2,9.5,19.5], [50.0,26.7,10.4,18.8], [63.1,26.3,11.1,19.8], [76.7,27.0,10.8,20.0],
    [17.0,49.3,8.7,19.8], [27.3,50.7,6.3,16.5], [36.5,47.5,11.6,19.5], [50.5,49.3,12.8,18.0], [66.6,49.3,12.8,18.0], [82.4,49.1,13.0,18.5],
    [12.4,70.3,10.4,18.4], [25.2,70.6,12.4,19.0], [40.7,69.3,9.5,19.7], [52.5,69.5,11.5,19.0], [66.0,70.5,12.0,18.5], [80.1,69.3,11.5,20.0]
  ];
  for (let n=1;n<=24;n++) {
    const ready = n <= count;
    const btn = document.createElement('button'); btn.type='button'; btn.className='hotspot '+(ready?'unlocked':'locked');
    btn.setAttribute('aria-label',`Porte ${n}${ready?', accessible':', verrouillée'}`);
    const [x,y,w,h]=spots[n-1]; Object.assign(btn.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
    btn.addEventListener('click',()=>ready?openDoor(n,btn):lockedClick(n,btn,count));
    desktop.append(btn);
    const card=document.createElement('button'); card.type='button'; card.className='door '+(ready?'unlocked':'locked');
    card.innerHTML=`<span>${n}</span><small>${ready?'À découvrir':'À venir'}</small><span class="symbol" aria-hidden="true">${ready?'✦':'❄'}</span>`;
    card.setAttribute('aria-label',`Porte ${n}${ready?', accessible':', verrouillée'}`);
    card.addEventListener('click',()=>ready?openDoor(n,card):lockedClick(n,card,count));
    mobile.append(card);
  }
}
function youtubeEmbed(url){
  try { const u=new URL(url); let id=''; if(u.hostname.includes('youtu.be')) id=u.pathname.slice(1); else if(u.hostname.includes('youtube.com')) id=u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop(); return id?`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`:null; } catch{return null;}
}
function renderContent(door){
  const box=$('#surprise-content'); box.replaceChildren();
  if(!door || !door.is_ready){box.textContent='La surprise se prépare encore. Reviens bientôt ✨';return;}
  const c=door.content_json||{};
  if(door.content_type==='text') { const p=document.createElement('p'); p.textContent=c.message||''; box.append(p); }
  else if(door.content_type==='image') { const img=document.createElement('img'); img.src=c.url||''; img.alt=c.alt||'Photographie surprise'; img.onerror=()=>{box.textContent='Cette photographie ne peut pas être chargée pour le moment.'}; box.append(img); if(c.caption){const p=document.createElement('p');p.textContent=c.caption;box.append(p);} }
  else if(door.content_type==='video') { const embed=youtubeEmbed(c.url||''); if(embed){const frame=document.createElement('iframe');frame.src=embed;frame.title='Vidéo surprise';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;box.append(frame);}else{const a=document.createElement('a');a.href=c.url||'#';a.target='_blank';a.rel='noopener';a.textContent='Regarder la vidéo';box.append(a);} }
  else if(door.content_type==='riddle') { const q=document.createElement('p');q.textContent=c.question||'';const b=document.createElement('button');b.className='reveal-button';b.textContent='Révéler la réponse';const answer=document.createElement('div');answer.className='answer';answer.hidden=true;answer.textContent=c.answer||'';b.addEventListener('click',()=>{answer.hidden=!answer.hidden;b.textContent=answer.hidden?'Révéler la réponse':'Masquer la réponse';});box.append(q,b,answer); }
  else if(door.content_type==='quiz') { const q=document.createElement('p');q.textContent=c.question||'';const options=document.createElement('div');options.className='quiz-options';const feedback=document.createElement('div');feedback.className='quiz-feedback';feedback.hidden=true;(c.options||[]).forEach((opt,i)=>{const b=document.createElement('button');b.className='quiz-option';b.textContent=opt.label||`Réponse ${i+1}`;b.addEventListener('click',()=>{feedback.hidden=false;feedback.textContent=opt.feedback|| (opt.correct?'Bonne réponse ! 🎉':'Ce n’est pas la bonne réponse.');options.querySelectorAll('button').forEach(x=>x.disabled=true);});options.append(b);});box.append(q,options,feedback); }
  else {box.textContent='La surprise n’est pas encore disponible.';}
}
async function openDoor(n,button){
  const door=doors.find(d=>d.door_number===n); if(button){button.classList.add('opening');} const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:240;
  window.setTimeout(()=>{if(button)button.classList.remove('opening');$('#modal-day').textContent=`${n} décembre 2026`; $('#modal-title').textContent=door?.content_json?.title||'Une surprise t’attend'; renderContent(door);lastFocus=button||document.activeElement;modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';$('.modal-close').focus();if(n===24)launchConfetti();},delay);
}
function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow='';lastFocus?.focus();}
function launchConfetti(){if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const symbols=['✦','❄','●','✧'];for(let i=0;i<55;i++){const el=document.createElement('i');el.className='confetti';el.textContent=symbols[i%symbols.length];el.style.left=Math.random()*100+'vw';el.style.animationDelay=Math.random()*.7+'s';el.style.color=['#e59b91','#8b9b7d','#e3c18b','#9db8c8'][i%4];document.body.append(el);setTimeout(()=>el.remove(),3600);}}
async function init(){
  if(!SUPABASE_URL||SUPABASE_URL.includes('VOTRE-PROJET')||!SUPABASE_ANON_KEY||SUPABASE_ANON_KEY.includes('VOTRE_CLE')){ $('#date-status').textContent='Calendrier en mode aperçu — connexion Supabase à configurer';renderDoors(24);doors=[];return; }
  try{supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);const {data,error}=await supabase.rpc('get_public_calendar');if(error)throw error;doors=data?.doors||[];const count=Number(data?.unlocked_through||0);renderDoors(count);$('#date-status').textContent=count===0?'Rendez-vous le 1er décembre à minuit ✨':count===24?'Les 24 surprises sont ouvertes 🎄':`${count} porte${count>1?'s':''} ${count>1?'sont':'est'} maintenant accessible${count>1?'s':''} ✨`;
  }catch(err){console.error(err);$('#date-status').textContent='Le calendrier rencontre un problème de connexion. Réessaie dans un instant.';renderDoors(0);showNotice('Impossible de charger le calendrier pour le moment.');}
}
$('.modal-close').addEventListener('click',closeModal);modal.addEventListener('click',e=>{if(e.target.dataset.close)closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeModal();});
init();
