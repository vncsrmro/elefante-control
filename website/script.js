const PIX_CONFIG = {
 key: 'pix@romei.ro',
 recipient: 'ELEFANTE CONTROL · SAO PAULO',
 brCode: '00020126340014br.gov.bcb.pix0112pix@romei.ro5204000053039865802BR5916Elefante Control6009SAO PAULO62070503***63043C1F'
};
const screens = {
 dashboard: {alt:'Painel de monitoramento e perfis do Elefante Control', caption:'Acompanhe CPU, GPU e memória. Escolha o perfil para o que você vai fazer agora.'},
 games: {alt:'Gerenciamento de jogos do Elefante Control', caption:'Encontre seus jogos e reúna os ajustes de prioridade, afinidade e GPU por aplicativo.'},
 debloat: {alt:'Controles de debloat e reversão do Windows', caption:'Revise apps e recursos do Windows. Escolha o que manter e confira as opções de Desfazer.'},
 tweaks: {alt:'Ajustes do sistema no Elefante Control', caption:'Veja os controles de desempenho, as configurações envolvidas e os ajustes disponíveis.'}
};
const profiles = {
 gamer: {tag:'GAMER & FPS / STEAM · EPIC · RIOT',title:'A partida começou.\nO resto pode esperar.',description:'Containers, bancos e serviços de trabalho não precisam disputar recursos com o seu jogo. Alterne o contexto e concentre os ajustes no que você está jogando — de CS2 e Valorant a Warzone, Fortnite e títulos AAA.',features:['Gerencie serviços de trabalho antes de jogar','Configure energia, prioridade e afinidade por jogo','Acompanhe o comportamento da sua máquina']},
 ai: {tag:'IA LOCAL / OLLAMA · COMFYUI · LM STUDIO',title:'Sua próxima ideia\nprecisa de espaço.',description:'Antes de carregar um modelo, entenda o que já está usando sua máquina. Reúna o monitoramento de memória e os ajustes do sistema para preparar o ambiente de IA local.',features:['Acompanhe a utilização de GPU e VRAM','Revise processos que disputam recursos','Explore os ajustes do perfil de IA local']},
 video: {tag:'VÍDEO / PREMIERE · AFTER EFFECTS · BLENDER',title:'Você cuida do corte.\nOrganize o que roda por trás.',description:'Da timeline à exportação, as prioridades mudam. O perfil de vídeo reúne os controles de CPU e memória para você revisar o ambiente antes de uma sessão de trabalho.',features:['Explore o perfil dedicado a vídeo e renderização','Revise os ajustes de agendamento da CPU','Monitore memória e GPU durante o trabalho']},
 dev: {tag:'DEV / DOCKER · WSL2 · BANCOS DE DADOS',title:'Do último commit\nà primeira partida.',description:'Seu ambiente de desenvolvimento não precisa ficar ligado o tempo todo. Gerencie serviços, alterne para jogar e retome o contexto de trabalho quando precisar.',features:['Gerencie Docker, WSL2 e bancos de dados','Consulte portas TCP e seus processos','Retome os serviços salvos no contexto anterior']}
};
function setupTabs(selector, onSelect) {
 const tabs = [...document.querySelectorAll(selector)];
 function activate(tab) { tabs.forEach(item => {const selected = item === tab; item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;});onSelect(tab); }
 tabs.forEach((tab,index) => {tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',event=>{let next=index; const vertical=tab.parentElement.getAttribute('aria-orientation')==='vertical';if(event.key===(vertical?'ArrowDown':'ArrowRight'))next=(index+1)%tabs.length;else if(event.key===(vertical?'ArrowUp':'ArrowLeft'))next=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();activate(tabs[next]);tabs[next].focus();});});
}
const screenOrder=['dashboard','games','debloat','tweaks'];
let currentScreenIndex=0;
function selectScreen(key){
 const idx=screenOrder.indexOf(key);
 if(idx!==-1)currentScreenIndex=idx;
 const screen=screens[key];
 const img=document.querySelector('#app-screen');
 const tab=document.querySelector(`[data-screen="${key}"]`);
 if(!screen||!img)return;
 document.querySelectorAll('[data-screen]').forEach(item=>{const sel=item===tab;item.setAttribute('aria-selected',String(sel));item.tabIndex=sel?0:-1;});
 document.querySelectorAll('[data-screen-thumb]').forEach(item=>item.setAttribute('aria-current',String(item.dataset.screenThumb===key)));
 const counter=document.querySelector('#screen-counter');
 if(counter)counter.textContent=`0${currentScreenIndex+1} / 0${screenOrder.length}`;
 img.classList.add('is-switching');
 setTimeout(()=>{
  img.src=`./assets/screen-${key}.png?v=20261124c`;
  img.alt=screen.alt;
  document.querySelector('#screen-caption').textContent=screen.caption;
  if(tab)document.querySelector('#screen-panel').setAttribute('aria-labelledby',tab.id);
  img.classList.remove('is-switching');
 },140);
}
setupTabs('[data-screen]',tab=>selectScreen(tab.dataset.screen));
document.querySelectorAll('[data-screen-thumb]').forEach(btn=>btn.addEventListener('click',()=>selectScreen(btn.dataset.screenThumb)));
document.querySelector('#screen-prev')?.addEventListener('click',()=>selectScreen(screenOrder[(currentScreenIndex-1+screenOrder.length)%screenOrder.length]));
document.querySelector('#screen-next')?.addEventListener('click',()=>selectScreen(screenOrder[(currentScreenIndex+1)%screenOrder.length]));
setupTabs('[data-profile]',tab=>{const data=profiles[tab.dataset.profile];document.querySelector('#profile-tag').textContent=data.tag;document.querySelector('#profile-title').replaceChildren(...data.title.split('\n').flatMap((line,i)=>i?[document.createElement('br'),document.createTextNode(line)]:[document.createTextNode(line)]));document.querySelector('#profile-description').textContent=data.description;document.querySelector('#profile-features').replaceChildren(...data.features.map(text=>{const item=document.createElement('li');item.textContent=text;return item;}));document.querySelector('#profile-panel').setAttribute('aria-labelledby',tab.id);document.querySelectorAll('[data-profile] b').forEach(el=>el.textContent=el.parentElement===tab?'−':'+');});
const modal=document.querySelector('#lightbox');const opener=document.querySelector('.screen-open');opener.addEventListener('click',()=>{const source=document.querySelector('#app-screen');const target=document.querySelector('#lightbox-image');target.src=source.src;target.alt=source.alt;document.querySelector('#lightbox-caption').textContent=source.alt;modal.showModal();});document.querySelector('#close-lightbox').addEventListener('click',()=>modal.close());modal.addEventListener('click',event=>{if(event.target===modal){const rect=modal.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)modal.close();}});modal.addEventListener('close',()=>opener.focus());
const menu=document.querySelector('.menu');const nav=document.querySelector('#nav');function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');nav.classList.remove('open');}menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');nav.classList.toggle('open',open);});nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus();}});
if('IntersectionObserver' in window){document.documentElement.classList.add('motion-ready');const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));}
const motionToggle=document.querySelector('#motion-toggle');function setMotion(paused){document.documentElement.classList.toggle('motion-paused',paused);motionToggle.setAttribute('aria-pressed',String(paused));motionToggle.textContent=paused?'Retomar movimento':'Pausar movimento';if(!paused&&typeof window.__startHeroLoop==='function')window.__startHeroLoop();}setMotion(false);motionToggle.addEventListener('click',()=>setMotion(motionToggle.getAttribute('aria-pressed')!=='true'));
let ticking=false;
const screenPanel=document.querySelector('#screen-panel');
function updateProgress(){
 const max=document.documentElement.scrollHeight-innerHeight;
 document.querySelector('.progress').style.transform=`scaleX(${max>0?scrollY/max:0})`;
 if(screenPanel&&!document.documentElement.classList.contains('motion-paused')){
  const rect=screenPanel.getBoundingClientRect();
  const center=rect.top+rect.height/2;
  const ratio=Math.max(-1,Math.min(1,(center-innerHeight/2)/(innerHeight/2)));
  screenPanel.style.setProperty('--stage-tilt',`${(ratio*-6.5).toFixed(2)}deg`);
  screenPanel.style.setProperty('--stage-scale',(1-Math.abs(ratio)*.035).toFixed(3));
 }
 ticking=false;
}
addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateProgress);ticking=true;}},{passive:true});addEventListener('resize',updateProgress);updateProgress();

const heroSection=document.querySelector('#inicio');
const heroArt=document.querySelector('.hero-art');
if(heroSection&&heroArt){
 let targetX=0,targetY=0,curX=0,curY=0,hovering=false,rafLoop=0;
 const tickHero=(t)=>{
  if(document.documentElement.classList.contains('motion-paused')){rafLoop=0;return;}
  curX+=(targetX-curX)*.11;
  curY+=(targetY-curY)*.11;
  const idleY=Math.sin(t*.0022)*10;
  const idleRot=Math.sin(t*.0014)*2.5;
  heroArt.style.setProperty('--mx',`${(curX*26).toFixed(1)}px`);
  heroArt.style.setProperty('--my',`${(curY*26).toFixed(1)}px`);
  heroArt.style.setProperty('--rx',`${(-curY*9).toFixed(2)}deg`);
  heroArt.style.setProperty('--ry',`${(curX*9).toFixed(2)}deg`);
  heroArt.style.setProperty('--ex',`${(curX*38).toFixed(1)}px`);
  heroArt.style.setProperty('--ey',`${(curY*34+idleY).toFixed(1)}px`);
  heroArt.style.setProperty('--erx',`${(-curY*14).toFixed(2)}deg`);
  heroArt.style.setProperty('--ery',`${(curX*18+idleRot).toFixed(2)}deg`);
  heroArt.style.setProperty('--es',hovering?'1.05':'1');
  rafLoop=requestAnimationFrame(tickHero);
 };
 window.__startHeroLoop=()=>{if(!rafLoop)rafLoop=requestAnimationFrame(tickHero);};
 heroSection.addEventListener('pointermove',e=>{
  const r=heroSection.getBoundingClientRect();
  targetX=Math.max(-.6,Math.min(.6,(e.clientX-r.left)/r.width-.5));
  targetY=Math.max(-.6,Math.min(.6,(e.clientY-r.top)/r.height-.5));
  hovering=true;
 });
 heroSection.addEventListener('pointerleave',()=>{targetX=0;targetY=0;hovering=false;});
 rafLoop=requestAnimationFrame(tickHero);
}

const stageOpener=document.querySelector('.screen-open');
const stageCursor=document.querySelector('.stage-cursor');
if(stageOpener&&stageCursor){
 stageOpener.addEventListener('pointermove',e=>{
  const r=stageOpener.getBoundingClientRect();
  const nx=(e.clientX-r.left)/r.width-.5;
  const ny=(e.clientY-r.top)/r.height-.5;
  stageCursor.style.left=`${(e.clientX-r.left).toFixed(1)}px`;
  stageCursor.style.top=`${(e.clientY-r.top).toFixed(1)}px`;
  if(screenPanel&&!document.documentElement.classList.contains('motion-paused')){
   screenPanel.style.setProperty('--panel-rx',`${(-ny*4.5).toFixed(2)}deg`);
   screenPanel.style.setProperty('--panel-ry',`${(nx*4.5).toFixed(2)}deg`);
  }
 });
 stageOpener.addEventListener('pointerleave',()=>{
  if(screenPanel){screenPanel.style.setProperty('--panel-rx','0deg');screenPanel.style.setProperty('--panel-ry','0deg');}
 });
}
if(location.protocol==='file:')document.querySelectorAll('a[download]').forEach(a=>a.href='../release/Elefante%20Control%20Setup%202.1.1.exe');
else if(location.hostname==='localhost'||location.hostname==='127.0.0.1')document.querySelectorAll('a[download]').forEach(a=>a.href='/download/Elefante-Control-Setup-2.1.1.exe');
const pixModal=document.querySelector('#pix-modal');
if(pixModal){
 const keyEl=document.querySelector('#pix-key-value');
 const recEl=document.querySelector('#pix-recipient');
 const copyBtn=document.querySelector('#copy-pix-btn');
 if(keyEl)keyEl.textContent=PIX_CONFIG.key;
 if(recEl)recEl.textContent=PIX_CONFIG.recipient;
 document.querySelectorAll('[data-open-pix]').forEach(btn=>btn.addEventListener('click',()=>pixModal.showModal()));
 document.querySelector('#close-pix')?.addEventListener('click',()=>pixModal.close());
 pixModal.addEventListener('click',e=>{if(e.target===pixModal){const r=pixModal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pixModal.close();}});
 copyBtn?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(PIX_CONFIG.key);copyBtn.textContent='Copiado ✓';setTimeout(()=>copyBtn.textContent='Copiar chave Pix',2200);}catch{}});
}
