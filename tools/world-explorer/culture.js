import cultures from '../../web/lib/world-explorer/country-culture.json';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const cultureFor=code=>cultures[code]||null;
export function flagHTML(code,name,size='normal'){
 const c=cultureFor(code);
 return c?'<img class="country-icon flag-'+esc(size)+'" src="data:image/svg+xml;base64,'+c.flagBase64+'" alt="Flag of '+esc(name)+'" width="64" height="48">':'';
}
export function localLanguageHTML(code,name){
 const c=cultureFor(code);if(!c)return '';
 return '<section class="language-bite" aria-label="Local language example"><div class="language-bite-title">'+flagHTML(code,name,'small')+'<div><span class="eyebrow">Local language spotlight</span><h3>'+esc(c.language)+'</h3></div></div><p>'+esc(c.context)+'</p><dl class="language-phrases">'+c.phrases.map(p=>'<div><dt lang="'+esc(c.lang)+'" dir="auto">'+esc(p.text)+'</dt><dd>'+esc(p.meaning)+'</dd></div>').join('')+'</dl><p class="language-prompt">Which phrase would you use to greet someone? Try it with a partner or say the English meaning.</p><details><summary>Language sources</summary><div class="source-links">'+c.sources.map(s=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.title)+'</a>').join(' ')+'</div></details></section>';
}
