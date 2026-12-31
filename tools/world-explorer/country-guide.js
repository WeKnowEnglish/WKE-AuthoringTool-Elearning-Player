import {geoOrthographic,geoPath} from 'd3-geo';
import world from './countries.json';
import rawProfiles from './profiles.json';
import cards from '../../web/lib/world-explorer/country-chapters.json';
import {flagHTML,localLanguageHTML} from './culture.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const root=document.getElementById('country-guide'),atlas=document.getElementById('atlas');
const levels=[['basic','Look & Read'],['explore','Explore'],['investigate','Investigate']];
const byIso=new Map(cards.map(c=>[c.iso2.toLowerCase(),c]));
const profiles=new Map(rawProfiles.map(p=>[p[7],p]));
let current=null,profile=null,active=0,level='explore';const state=new Map();
const progress=()=>state.get(current.iso2.toLowerCase());
function visual(chapter){
 if(chapter.id==='people-languages')return localLanguageHTML(current.iso2.toLowerCase(),current.name);
 const f=world.features.find(f=>f.id===profile[0]);const point=f.properties.label;
 const projection=geoOrthographic().clipAngle(90).rotate([-point[0],-point[1]]).scale(178).translate([320,220]);
 const path=geoPath(projection);
 const map='<svg viewBox="0 0 640 440" role="img" aria-label="Natural Earth globe centered on '+esc(current.name)+'"><defs><radialGradient id="sea"><stop stop-color="#b6dce1"/><stop offset="1" stop-color="#729eae"/></radialGradient></defs><circle cx="320" cy="220" r="178" fill="url(#sea)" stroke="#6e9ead" stroke-width="2"/>'+world.features.map(x=>'<path d="'+(path(x)||'')+'" fill="'+(x.id===f.id?'#e9bc78':'#cad9c9')+'" stroke="#8ea9a0" stroke-width=".55"/>').join('')+'<circle cx="320" cy="220" r="4" fill="#226784" stroke="white" stroke-width="2"/><text x="320" y="420" text-anchor="middle" fill="#226784" font-size="18" font-weight="800">'+esc(current.name)+'</text></svg>';
 if(active===0)return '<div class="art-frame">'+map+'</div><figcaption>Natural Earth · geographic country locator</figcaption>';
 if(active===1||active===6)return '<div class="art-frame data-art"><div class="data-label"><span>'+esc(current.name)+'</span></div><div class="data-number">'+esc(profile[4])+'<span> million</span></div><p>Population · 2025 estimate (UNData)</p><div class="data-foot"><span>'+ (profile[0]==='ZAF'?'Capitals':'Capital')+' <b>'+esc(profile[3])+'</b></span><span>Region <b>'+esc(profile[2])+'</b></span></div></div><figcaption>Dated estimate · not an exact live count</figcaption>';
 if(active===5)return '<div class="art-frame review-art"><div><span class="fact-label">Discover heritage</span><strong>'+esc(profile[5])+'</strong></div><div><span class="fact-label">Another place</span><strong>'+esc(profile[6])+'</strong></div></div><figcaption>UNESCO heritage places · explore the chapter sources</figcaption>';
 const words=chapter.glossary||[];
 return '<div class="art-frame review-art"><div class="review-visual-label"><span aria-hidden="true" style="font-size:40px;color:#226784">'+(['⌖','▤','◒','☀','◉','⌂','▥','✓'][active])+'</span></div><div><span class="fact-label">Explore</span><strong>'+esc(chapter.title)+'</strong></div>'+words.slice(0,3).map(word=>'<div><span class="fact-label">Key language</span><strong>'+esc(word)+'</strong></div>').join('')+'</div><figcaption>Geography vocabulary · '+esc(current.name)+'</figcaption>';
}
function activityHTML(c){
 const a=c.activity,chosen=progress().answers[active],done=progress().completed.has(active);
 if(a.type==='choice')return '<section class="quiz-card"><div class="quiz-title"><span class="eyebrow">Quick check</span><span class="quiz-state">'+(done?'✓ Complete':'Think it through')+'</span></div><fieldset class="v-question"><legend>'+esc(a.prompt)+'</legend>'+a.choices.map((choice,i)=>'<label class="v-option"><input type="radio" name="country-answer" value="'+i+'" '+(chosen===i?'checked':'')+'><span>'+esc(choice)+'</span></label>').join('')+'<div class="quiz-actions"><button class="small-btn" data-check>Check answer</button></div><div class="feedback '+(done?'yes':'')+'" role="status">'+(done?'Correct. '+esc(a.feedback):'')+'</div></fieldset></section>';
 return '<section class="quiz-card"><div class="quiz-title"><span class="eyebrow">Think & explain</span><span class="quiz-state">'+(done?'✓ Reviewed':'Think it through')+'</span></div><p>'+esc(a.prompt)+'</p><p class="note">Say your answer aloud or discuss it with a partner.</p><button class="small-btn" data-reveal>Show guidance</button><div class="feedback '+(done?'yes':'')+'" role="status">'+(done?esc(a.feedback):'')+'</div></section>';
}
function render(focus=false){
 const c=current.chapters[active],p=progress(),count=p.completed.size;
 root.innerHTML='<div class="guide-shell"><div class="guide-top"><button class="back-globe" data-back-globe>← Back to globe</button><div class="guide-identity"><span>'+esc(current.name)+'</span></div><div class="guide-progress"><span id="country-progress">'+count+' / 8 reviewed</span><span class="progress-track"><span style="width:'+(100*count/8)+'%"></span></span></div></div><div class="guide-title-row"><div><span class="eyebrow">Country · '+esc(current.region)+'</span><h1 class="guide-country-title">'+flagHTML(current.iso2.toLowerCase(),current.name,'guide')+'<span>Explore '+esc(current.name)+'</span></h1></div><div class="v-levels" role="group" aria-label="Reading level">'+levels.map(l=>'<button data-level="'+l[0]+'" aria-pressed="'+(l[0]===level)+'">'+l[1]+'</button>').join('')+'</div></div><nav class="v-bites" aria-label="Country chapters">'+current.chapters.map((b,k)=>'<button data-bite="'+k+'" aria-label="'+(k+1)+'. '+esc(b.title)+'" aria-current="'+(k===active?'step':'false')+'"><span class="v-step '+(p.completed.has(k)?'done':'')+'">'+(p.completed.has(k)?'✓':k+1)+'</span><span class="bite-label">'+esc(b.title)+'</span></button>').join('')+'</nav><article class="chapter" aria-labelledby="chapter-title"><figure class="chapter-art">'+visual(c)+'</figure><div class="chapter-body"><div class="chapter-kicker">Chapter '+(active+1)+' of 8</div><h2 id="chapter-title" tabindex="-1">'+esc(c.title)+'</h2><p class="chapter-reading">'+esc(c.reading[level])+'</p>'+activityHTML(c)+'<details class="chapter-sources"><summary>Sources for this chapter</summary><div>'+c.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>').join(' ')+'</div></details></div></article><div class="chapter-footer">'+(active?'<button class="small-btn" data-bite="'+(active-1)+'">← Previous chapter</button>':'<span></span>')+'<details class="v-glossary"><summary>Key words</summary><p>'+c.glossary.map(esc).join(' · ')+'</p></details>'+(active<7?'<button class="next-chapter" data-bite="'+(active+1)+'">Next chapter →</button>':'<button class="next-chapter" data-back-globe>Explore the world →</button>')+'</div></div>';
 if(focus)root.querySelector('#chapter-title').focus({preventScroll:true});
}
root.addEventListener('change',e=>{if(e.target.name!=='country-answer')return;progress().answers[active]=Number(e.target.value);progress().completed.delete(active);root.querySelector('.feedback').textContent='';root.querySelector('.quiz-state').textContent='Think it through';root.querySelector('#country-progress').textContent=progress().completed.size+' / 8 reviewed';root.querySelector('.progress-track span').style.width=(100*progress().completed.size/8)+'%';const step=root.querySelector('[data-bite="'+active+'"] .v-step');step.textContent=active+1;step.classList.remove('done')});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!current)return;
 if(b.dataset.level){level=b.dataset.level;progress().level=level;render();root.querySelector('[data-level="'+level+'"]').focus()}
 else if(b.dataset.bite!==undefined){active=+b.dataset.bite;progress().active=active;render(true);window.scrollTo(0,0)}
 else if(b.hasAttribute('data-back-globe')){root.hidden=true;atlas.hidden=false;window.scrollTo(0,0);window.dispatchEvent(new Event('world-explorer-return'))}
 else if(b.hasAttribute('data-check')||b.hasAttribute('data-reveal')){
 const a=current.chapters[active].activity,p=progress(),f=root.querySelector('.feedback');
 if(a.type==='choice'&&p.answers[active]===undefined){f.textContent='Choose an answer first.';f.className='feedback try';return}
 const ok=a.type==='open'||p.answers[active]===a.correctIndex;if(ok)p.completed.add(active);else p.completed.delete(active);
 const answer=(a.type==='open'?'':ok?'Correct. ':'Try again. The answer is: ')+a.feedback;
 f.textContent=answer;f.className='feedback '+(ok?'yes':'try');root.querySelector('.quiz-state').textContent=ok?'✓ Reviewed':'Try again';root.querySelector('#country-progress').textContent=p.completed.size+' / 8 reviewed';root.querySelector('.progress-track span').style.width=(100*p.completed.size/8)+'%';
 const step=root.querySelector('[data-bite="'+active+'"] .v-step');step.textContent=ok?'✓':active+1;step.classList.toggle('done',ok);
 }
});
export function openCountry(iso2){current=byIso.get(iso2);profile=profiles.get(iso2);if(!current||!profile)return;if(!state.has(iso2))state.set(iso2,{active:0,level:'explore',answers:{},completed:new Set()});active=progress().active;level=progress().level;atlas.hidden=true;root.hidden=false;render(true);window.scrollTo(0,0)}
