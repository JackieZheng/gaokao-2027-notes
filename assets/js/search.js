(function(){
var fab=document.getElementById('searchFab'),panel=document.getElementById('searchPanel'),
    input=document.getElementById('searchInput'),results=document.getElementById('searchResults'),
    meta=document.getElementById('searchMeta'),btnClear=document.getElementById('searchClear'),
    btnClose=document.getElementById('searchClose'),
    prog=document.getElementById('searchProgress'),pbar=document.getElementById('searchProgressBar'),
    hist=document.getElementById('searchHistory'),histList=document.getElementById('searchHistoryList'),
    histClear=document.getElementById('searchHistoryClear');
if(!fab||!panel||!input||!results)return;
var IDX='assets/search-index.js?v=5.0.1',KEY='gaokao_search_q_v1',MAX=60;
var HKEY='gaokao_search_history_v1',HMAX=8,histSuppress=false;
 
var histSel=-1,histTimer=null;
 
var MF=null,IDXBYTES=0,ready=false,loading=false,timer=null;
function mb(n){return (n/1048576).toFixed(1)+' MB';}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function escRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function hint(){meta.textContent='可输入多个关键词，用空格分隔（或关系）。Windows下Ctrl+F，苹果电脑⌘+F，打开"全文检索"功能。';
  results.innerHTML='<div class="search-empty">支持全文检索，未加载的笔记也能搜到。</div>';}
 
function getHist(){try{return JSON.parse(localStorage.getItem(HKEY)||'[]');}catch(e){return [];}}
function saveHist(a){try{localStorage.setItem(HKEY,JSON.stringify(a));}catch(e){}}
function addHist(q){q=String(q||'').trim();if(!q)return;
  var a=getHist().filter(function(x){return x!==q;});a.unshift(q);
  if(a.length>HMAX)a=a.slice(0,HMAX);saveHist(a);}
function removeHist(q){saveHist(getHist().filter(function(x){return x!==q;}));}
function renderHist(){
  if(!hist||!histList)return;
  var a=getHist();
  if(!a.length){
     
    histList.innerHTML='<li class="search-history-empty">暂无搜索历史，搜索过的关键词会显示在这里</li>';
    hist.hidden=false;histSel=-1;return;
  }
  var h=[];
  for(var i=0;i<a.length;i++){
    var q=esc(a[i]);
    h.push('<li class="search-history-item">'
      +'<button type="button" class="sh-q" data-i="'+i+'" data-q="'+q+'" title="'+q+'">'+q+'</button>'
      +'<button type="button" class="sh-del" data-i="'+i+'" data-q="'+q+'" aria-label="删除历史关键词 '+q+'">&times;</button>'
      +'</li>');
  }
  histList.innerHTML=h.join('');
  hist.hidden=false;
  if(histSel>=a.length)histSel=a.length-1;
  setHistSel();
}
 
function setHistSel(){
  var items=histList?histList.querySelectorAll('.sh-q'):[];
  if(histSel>=items.length)histSel=items.length-1;
  for(var i=0;i<items.length;i++)items[i].classList.toggle('active',i===histSel);
  if(histSel>=0&&items[histSel]){try{items[histSel].scrollIntoView({block:'nearest'});}catch(e){}}
}
 
function commitHist(q){
  q=String(q||'').trim();if(!q)return;
  input.value=q;addHist(q);histSel=-1;
  if(histTimer)clearTimeout(histTimer);
  histTimer=setTimeout(function(){run(true);if(hist)hist.hidden=true;},180);
  histSuppress=true;input.focus();
}
function open(){
  if(panel.classList.contains('open'))return;
   
  panel.classList.add('open');fab.classList.add('is-hidden');
  _gkSet();
  if(window.__gkPanelsExclusive){window.__gkPanelsExclusive('searchPanel');}
  fab.setAttribute('aria-expanded','true');
  if(!input.value){try{input.value=localStorage.getItem(KEY)||'';}catch(e){}}
  if(!ready){load();}else{run(false);}
  setTimeout(function(){input.focus();},140);
  if(window.__gkSyncFabLock){window.__gkSyncFabLock();}
}
function close(){panel.classList.remove('open');fab.classList.remove('is-hidden');
  fab.setAttribute('aria-expanded','false');if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
window.__gkSearchClose=close;
function _gkSet(h){if(typeof window.__gkSettingsHide==='function')window.__gkSettingsHide(h);}
function setProgress(p){
  if(!prog)return;
  prog.hidden=false;
  if(p===null){prog.classList.add('indet');pbar.style.width='35%';}
  else{prog.classList.remove('indet');pbar.style.width=Math.max(3,Math.min(100,p*100))+'%';}
}
function hideProgress(){if(prog)prog.hidden=true;}
 
function loadMeta(received,partsDone,partsTotal){
  var pct=IDXBYTES?Math.min(99,Math.round(received/IDXBYTES*100)):0;
  meta.textContent='首次载入全文索引，正在下载 '
    +mb(received)+(IDXBYTES?' / '+mb(IDXBYTES)+'（'+pct+'%）':'')
    +(partsTotal>1?'，分片 '+partsDone+'/'+partsTotal:'');
}
function fail(msg){loading=false;hideProgress();
  meta.textContent=msg||'索引载入失败，请刷新页面重试';}
function finish(){
  loading=false;hideProgress();
  ready=!!(window.SEARCH_INDEX&&window.SEARCH_INDEX.length);
  if(ready){run(false);}else{fail();}
}
 
function loadManifest(){
  var s=document.createElement('script');s.src=IDX;
  s.onload=function(){
    MF=window.SEARCH_INDEX_MANIFEST;
    if(!MF||!MF.parts||!MF.parts.length){fail();return;}
    IDXBYTES=MF.total||0;
    if(location.protocol==='http:'||location.protocol==='https:'){
      if(window.fetch&&window.ReadableStream){loadParts();}else{loadScripts();}
    }else{loadScripts();}
  };
  s.onerror=function(){fail();};
  document.head.appendChild(s);
}
 
function loadScripts(){
  var i=0,n=MF.parts.length,received=0;
  meta.textContent='首次载入全文索引，正在下载…';
  results.innerHTML='<div class="search-empty">索引文件约 '+mb(IDXBYTES)+'，请稍候，载入完成后自动显示结果。</div>';
  setProgress(null);
  function next(){
    if(i>=n){finish();return;}
    var s=document.createElement('script');s.src=MF.parts[i];
    s.onload=function(){
      received+=(MF.sizes&&MF.sizes[i])||0;i++;
      setProgress(IDXBYTES?Math.min(1,received/IDXBYTES):null);
      loadMeta(received,i,n);
      next();
    };
    s.onerror=function(){fail();};
    document.head.appendChild(s);
  }
  next();
}
 
function loadParts(){
  var n=MF.parts.length,chunks=new Array(n),done=0,received=0,dead=false;
  loadMeta(0,0,n);
  results.innerHTML='<div class="search-empty">索引文件约 '+mb(IDXBYTES)+'，请稍候，载入完成后自动显示结果。</div>';
  setProgress(IDXBYTES?0:null);
  MF.parts.forEach(function(u,k){
    fetch(u).then(function(r){
      if(!r.ok)throw new Error('http'+r.status);
      if(!r.body||!r.body.getReader)throw new Error('no stream');
      var reader=r.body.getReader(),buf=[];
      function pump(){
        return reader.read().then(function(res){
          if(res.done){
            chunks[k]=buf;done++;
            loadMeta(received,done,n);
            if(done===n){
              var all=[];
              for(var i=0;i<n;i++)for(var j=0;j<chunks[i].length;j++)all.push(chunks[i][j]);
              var blob=new Blob(all,{type:'text/javascript'});
              var url=URL.createObjectURL(blob);
              var s=document.createElement('script');s.src=url;
              s.onload=function(){URL.revokeObjectURL(url);finish();};
              s.onerror=function(){URL.revokeObjectURL(url);fail();};
              document.head.appendChild(s);
            }
            return;
          }
          received+=res.value.length;buf.push(res.value);
          setProgress(IDXBYTES?Math.min(1,received/IDXBYTES):null);
          loadMeta(received,done,n);
          return pump();
        });
      }
      return pump();
    }).catch(function(){if(!dead){dead=true;window.SEARCH_INDEX=null;loadScripts();}});
  });
}
function load(){
  if(ready||loading)return;
  loading=true;
  meta.textContent='首次载入全文索引，正在读取清单…';
  results.innerHTML='<div class="search-empty">正在读取索引清单，稍候按实际大小显示。</div>';
  setProgress(null);
  loadManifest();
}
function find(kws){
  var idx=window.SEARCH_INDEX||[],out=[];
  for(var i=0;i<idx.length;i++){
    var d=idx[i],n=0,best='',kw='';
    for(var j=0;j<d.p.length;j++){
      var s=d.p[j],hit=0,first='';
      for(var k=0;k<kws.length;k++){
        if(s.indexOf(kws[k])>=0){hit++;if(!first)first=kws[k];}
      }
      if(hit){n++;if(!best){best=s;kw=first;}}
    }
    if(n)out.push({a:d.a,t:d.t,n:n,s:best,kw:kw});
  }
  out.sort(function(x,y){return (y.n-x.n)||(x.t.length-y.t.length);});
  return out;
}
function snip(s,kws,kw){
  var i=s.indexOf(kw);if(i<0)i=0;
  var st=Math.max(0,i-28),en=Math.min(s.length,i+kw.length+42);
  var t=esc(s.slice(st,en));
  var pat=kws.map(function(w){return escRe(esc(w));}).join('|');
  if(pat)t=t.replace(new RegExp('('+pat+')','g'),'<em class="search-hit-kw">$1</em>');
  return (st>0?'…':'')+t+(en<s.length?'…':'');
}
function clearHits(){
  var a=document.querySelectorAll('.search-hit');
  for(var i=0;i<a.length;i++)a[i].classList.remove('search-hit');
  var b=document.querySelectorAll('span.search-hit-kw'),ps=[];
  for(var j=b.length-1;j>=0;j--){var s=b[j],t=document.createTextNode(s.textContent);
    ps.push(s.parentNode);s.parentNode.replaceChild(t,s);}
   
  for(var k=0;k<ps.length;k++){if(ps[k]&&ps[k].normalize)ps[k].normalize();}
}
function wrapKw(el,kw){
  if(!kw)return;
  var tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null,false),nodes=[],n;
  while((n=tw.nextNode())){
    if(n.nodeValue.indexOf(kw)<0)continue;
    var p=n.parentNode;
     
    if(p&&p.closest&&p.closest('sup,span.search-hit-kw'))continue;
    nodes.push(n);
  }
  for(var i=0;i<nodes.length;i++){
    var node=nodes[i],parts=node.nodeValue.split(kw),f=document.createDocumentFragment();
    for(var k=0;k<parts.length;k++){
      if(k){var e=document.createElement('span');e.className='search-hit-kw';e.textContent=kw;f.appendChild(e);}
      if(parts[k])f.appendChild(document.createTextNode(parts[k]));
    }
    node.parentNode.replaceChild(f,node);
  }
}
 
function pageRest(cb){
  var dirty=true,raf=0,ro=null;
  function arm(){
    if(raf)return;
    raf=requestAnimationFrame(function(){
      raf=0;
      if(dirty){dirty=false;arm();return;}
      cb();
    });
  }
  function mark(){dirty=true;arm();}
  window.addEventListener('scroll',mark,{passive:true});
  if('onscrollend' in window)window.addEventListener('scrollend',mark,{passive:true});
  if('ResizeObserver' in window){try{ro=new ResizeObserver(mark);ro.observe(document.body);}catch(e){ro=null;}}
  mark();
  return function stop(){
    window.removeEventListener('scroll',mark);
    if('onscrollend' in window)window.removeEventListener('scrollend',mark);
    if(ro){try{ro.disconnect();}catch(e){}}
    if(raf){cancelAnimationFrame(raf);raf=0;}
  };
}
function locate(root,q){
  if(!root)return;
  clearHits();
   
  var _rested=false;
  function _rest(){if(_rested)return;_rested=true;if(window.__gkSearchRest)window.__gkSearchRest();}
   
  var words=String(q||'').split(/\s+/).filter(Boolean)
            .sort(function(a,b){return b.length-a.length;});
  if(!words.length){root.scrollIntoView();_rest();return;}
   
  var blocks=root.querySelectorAll('p,li,h2,h3,h4,td,blockquote,.callout,h1'),target=null;
  for(var i=0;i<blocks.length&&!target;i++){
    var txt=blocks[i].textContent;
    for(var j=0;j<words.length;j++){
      if(txt.indexOf(words[j])>=0){target=blocks[i];break;}
    }
  }
  if(!target){
     
    var h1el=root.querySelector('h1[id]');
    if(h1el){target=h1el;}
    else{root.scrollIntoView();_rest();return;}
  }
  target.classList.add('search-hit');
  for(var w=0;w<words.length;w++)wrapKw(target,words[w]);
   
  var desired=window.innerHeight/2;
   
  var kwEl=target.querySelector('.search-hit-kw')||null;
  var cEl=kwEl||target;
  function searchCenter(){if(cEl.isConnected)cEl.scrollIntoView({block:'center'});}
  searchCenter();
   
  var settles=0,lastH=-1,stable=0,alive=true;
  function probe(){
    if(!alive)return;
    if(!cEl.isConnected){alive=false;_rest();return;}
    var cr=cEl.getBoundingClientRect();
    var top=cr.top+cr.height/2;    
    var h=document.documentElement.scrollHeight||document.body.scrollHeight;
    var loading=document.querySelectorAll('.note-slot[data-loaded]:not([data-ready])').length;
    if(Math.abs(top-desired)>60){
      if(++settles>40){alive=false;_rest();return;}
      searchCenter();stable=0;lastH=-1;
    }else if(loading>0){
      stable=0;lastH=-1;
    }else if(h===lastH){
      if(++stable>=4){alive=false;_rest();return;}
    }else{stable=0;lastH=h;}
    requestAnimationFrame(probe);
  }
  requestAnimationFrame(probe);
}
window.__searchLocate=function(root,q){locate(root,q);};
function run(save){
  var q=input.value.trim();
  if(!q){hint();if(save){try{localStorage.removeItem(KEY);}catch(e){}}return;}
  if(!ready){if(!loading)meta.textContent='正在载入全文索引…';return;}
  if(save){try{localStorage.setItem(KEY,q);}catch(e){}addHist(q);}
  var kws=q.split(/\s+/).filter(Boolean),out=find(kws);
  if(!out.length){meta.textContent='没有找到匹配的笔记';
    results.innerHTML='<div class="search-empty">换个关键词试试（多个词用空格分隔，或关系）。</div>';return;}
  meta.textContent='共 '+out.length+' 篇命中'+(out.length>MAX?'，显示前 '+MAX+' 篇':'');
  var h=[];
  for(var i=0;i<Math.min(MAX,out.length);i++){
    var r=out[i];
     
    h.push('<a class="search-item" href="#'+esc(r.a)+'" data-kw="'+esc(kws.join(' '))+'">'
      +'<span class="si-t">'+esc(r.t)+'</span>'
      +'<span class="si-s">'+snip(r.s,kws,r.kw)+'</span>'
      +'<span class="si-n">命中 '+r.n+' 段</span></a>');
  }
  results.innerHTML=h.join('');
}
fab.addEventListener('click',function(e){e.stopPropagation();
  if(panel.classList.contains('open'))close();else open();});
btnClose.addEventListener('click',function(e){e.stopPropagation();close();});
btnClear.addEventListener('click',function(e){e.stopPropagation();
  input.value='';run(true);input.focus();});
results.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('a.search-item'):null;
  if(!a)return;
  close();
  if(document.querySelector('.note-slot'))return;
  e.preventDefault();
  var id=(a.getAttribute('href')||'').replace(/^#/,''),t=document.getElementById(id);
  locate(t?(t.closest?t.closest('article.note')||t:t):null,a.getAttribute('data-kw')||'');
});
document.addEventListener('click',function(e){
  if(!panel.classList.contains('open'))return;
  var t=e.target;
  if(t&&t.closest&&(t.closest('#searchPanel')||t.closest('#searchFab')))return;
  close();
});
document.addEventListener('keydown',function(e){
   
  if((e.ctrlKey||e.metaKey)&&(e.key==='f'||e.key==='F')){
    e.preventDefault();
    if(panel.classList.contains('open')){input.focus();}else{open();}
    return;
  }
  if(e.key==='Escape'&&panel.classList.contains('open'))close();
});
input.addEventListener('input',function(){
   
  if(hist)hist.hidden=true;
   
  clearTimeout(timer);timer=setTimeout(function(){run(true);},350);});
input.addEventListener('keydown',function(e){
   
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    if(hist&&!hist.hidden){
      var ha=getHist();if(!ha.length)return;
      e.preventDefault();
      histSel+=(e.key==='ArrowDown'?1:-1);
      if(histSel>=ha.length)histSel=ha.length-1;
      if(histSel<0)histSel=-1;
      setHistSel();
      return;
    }
  }
  if(e.key==='Enter'){
    e.preventDefault();clearTimeout(timer);
     
    if(hist&&!hist.hidden&&histSel>=0){
      var a=getHist();
      if(a[histSel]!=null){commitHist(a[histSel]);return;}
    }
    run(true);if(hist)hist.hidden=true;
  }
});
 
function showHist(force){
  if(!hist)return;
  renderHist();
  if(!force&&histSuppress){histSuppress=false;hist.hidden=true;return;}
  hist.hidden=false;
}
input.addEventListener('focus',function(){showHist(false);});
input.addEventListener('click',function(){showHist(true);});
 
if(hist)hist.addEventListener('mousedown',function(e){e.preventDefault();});
 
if(results)results.addEventListener('mousedown',function(e){e.preventDefault();});
 
input.addEventListener('blur',function(){if(hist)hist.hidden=true;histSuppress=false;});
 
if(histList)histList.addEventListener('click',function(e){
  var d=e.target.closest?e.target.closest('[data-q]'):null;
  if(!d)return;
  var q=d.getAttribute('data-q');
  if(d.classList.contains('sh-del')){
    removeHist(q);renderHist();e.stopPropagation();return;
  }
  commitHist(q);e.stopPropagation();
});
if(histList)histList.addEventListener('mouseover',function(e){
  var d=e.target.closest?e.target.closest('.sh-q'):null;
  if(!d)return;
  var i=parseInt(d.getAttribute('data-i'),10);
  if(i===histSel)return;
  histSel=i;setHistSel();
});
if(histClear)histClear.addEventListener('click',function(e){
  e.stopPropagation();saveHist([]);renderHist();
});
hint();
})();
