(function(){
  var slots=[].slice.call(document.querySelectorAll('.note-slot'));
  if(!slots.length)return;
   
  function load(s){if(s.getAttribute('data-loaded'))return;s.setAttribute('data-loaded','1');
    var u=s.getAttribute('data-src');
    fetch(u).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(h){
      s.innerHTML=h;s.classList.add('loaded');
      var art=s.querySelector('article.note');
      if(art){
         
        art.style.contentVisibility='visible';
        var real=art.offsetHeight;
        if(real)art.style.containIntrinsicSize='auto '+real+'px';
        art.style.contentVisibility='';
      }
      s.setAttribute('data-ready','1');
       
      try{if(window.__gkSyncNow)window.__gkSyncNow();}catch(e){}
    })
    .catch(function(){s.innerHTML='<div class="slot-error">内容加载失败，请刷新页面重试</div>';
      s.setAttribute('data-ready','1');});}
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){load(e.target);io.unobserve(e.target);}});},{rootMargin:'800px 0px'});
    slots.forEach(function(s){io.observe(s);});
  }else{slots.forEach(load);}
   
  function go(h,kw){
     
    window.__gkSearchLock="";window.__gkSearchArmed=false;
    var id=h.replace(/^#/,'');
    var slot=document.querySelector('.note-slot[data-anchor="'+id+'"]');
    if(!slot){
       
      var tg=document.getElementById(id);
      if(!tg)return false;
      tg.scrollIntoView();
       
      window.__gkJumpLock=id;
      try{history.replaceState(null,'',h);}catch(e){}
      return true;
    }
    if(!slot.getAttribute('data-loaded'))load(slot);
     
    var _proceeded=false;
    function _proceed(){if(_proceeded)return;_proceeded=true;
      requestAnimationFrame(function(){
        var tg=document.getElementById(id)||slot;
        if(!tg)return;
         
        if(kw&&window.__searchLocate){
           
          try{window.__gkSetTitle(id);}catch(e){}
          window.__gkSearchLock=id;
           
          window.__gkJumpLock=id;
          window.__gkSearchRest=function(){window.__gkSearchArmed=true;};
          window.__searchLocate(slot,kw);
          return;
        }
        tg.scrollIntoView();
         
        window.__gkJumpLock=id;
         
        requestAnimationFrame(function(){
          var r=tg.getBoundingClientRect();
          if(Math.abs(r.top)>2)window.scrollBy(0,r.top);
        });
      });
    }
    if(slot.getAttribute('data-ready')){_proceed();}
    else{
      var _mo=new MutationObserver(function(){
        if(slot.getAttribute('data-ready')){_mo.disconnect();_proceed();}
      });
      _mo.observe(slot,{attributes:true,attributeFilter:['data-ready']});
    }
     
    try{history.replaceState(null,'',h);}catch(e){}
    return true;
  }
  document.addEventListener('click',function(e){var a=e.target.closest?e.target.closest('a[href^="#"]'):null;
    if(a){var h=a.getAttribute('href');if(h&&h.length>1){
      if(go(h,a.getAttribute('data-kw')||''))e.preventDefault();}}});
  if(location.hash&&location.hash.length>1)go(location.hash,'');
   
  window.go=go;
   
  function __gkSearchUnlock(){window.__gkSearchLock="";window.__gkSearchArmed=false;}
  function __gkJumpUnlock(){window.__gkJumpLock="";}
  function __gkUnlockAll(){__gkSearchUnlock();__gkJumpUnlock();}
   
  window.__gkUnlockAll=__gkUnlockAll;
   
  window.addEventListener('scroll',function(){
    if(!window.__gkSearchArmed)return;
     
    var hit=document.querySelector('.search-hit');
    if(!hit||!hit.isConnected){__gkSearchUnlock();}
  },{passive:true});
   
  window.addEventListener('wheel',function(){if(window.__gkSearchArmed||window.__gkJumpLock)__gkUnlockAll();},{passive:true});
  window.addEventListener('touchstart',function(){if(window.__gkSearchArmed||window.__gkJumpLock)__gkUnlockAll();},{passive:true});
  window.addEventListener('keydown',function(e){if(!(window.__gkSearchArmed||window.__gkJumpLock))return;
    if(e.key==='PageUp'||e.key==='PageDown'||e.key==='Home'||e.key==='End'||e.key==='ArrowUp'||e.key==='ArrowDown'||e.key===' ')__gkUnlockAll();},{passive:true});
  })();


/* ===== v3.0.0 片段修复：朗读按钮 + 「注」角标（运行时） ===== */
(function(){
  var BTN='<button class="gk-tts-title-btn" type="button" data-anchor="{a}" aria-label="朗读本篇">'+
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">'+
    '<path d="M4 9v6h4l5 4V5l-5 4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'+
    '<path d="M16.5 9.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'+
    '<path d="M18.7 7.3a7 7 0 0 1 0 9.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'+
    '</svg></button>';
  var NOTE_SVG='<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false">'+
    '<circle cx="10" cy="10" r="9.4" fill="#1F6FB2"/>'+
    '<text x="10" y="14.3" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" '+
    'font-family="\'Microsoft YaHei\',\'PingFang SC\',\'SimHei\',sans-serif">注</text></svg>';
  function patch(root){
    if(!root||root.nodeType!==1)return;
    // 权威锚点取父 .note-slot 的 data-anchor（v3 全量重建后 401 篇旧分片的
    // h1.id 仍是旧锚点，直接用 h1.id 会导致播放串篇/跳转错位）。
    var slot=root.closest?root.closest('.note-slot'):(root.classList&&root.classList.contains('note-slot')?root:null);
    var slotAnchor=slot?slot.getAttribute('data-anchor'):'';
    // 1) 补朗读按钮：h1[id] 且尚无按钮；同时把 h1.id 纠正为 slot 锚点
    var hs=root.matches&&root.matches('h1[id]')?[root]:root.querySelectorAll('h1[id]');
    for(var i=0;i<hs.length;i++){
      var h=hs[i];
      if(slotAnchor && h.getAttribute('id')!==slotAnchor) h.setAttribute('id',slotAnchor);
      var a=slotAnchor || h.getAttribute('id'); if(!a)continue;
      var oldBtn=h.querySelector('.gk-tts-title-btn');
      if(oldBtn){
        // 旧分片自带的按钮 data-anchor 是旧 h1.id，纠正为 slot 锚点
        if(slotAnchor && oldBtn.getAttribute('data-anchor')!==slotAnchor)
          oldBtn.setAttribute('data-anchor',slotAnchor);
        continue;
      }
      var tmp=document.createElement('div'); tmp.innerHTML=BTN.replace('{a}',a);
      h.appendChild(tmp.firstChild);
    }
    // 2) 文字角标 → SVG「注」
    var sups=root.matches&&root.matches('sup.fn-ref')?[root]:root.querySelectorAll('sup.fn-ref[data-term]');
    for(var j=0;j<sups.length;j++){
      var sp=sups[j];
      if(sp.querySelector('svg'))continue;
      sp.innerHTML=NOTE_SVG;
    }
  }
  function scanAll(){ patch(document); }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scanAll);
  else scanAll();
  // 懒加载片段注入后修补
  var mo=new MutationObserver(function(recs){
    for(var i=0;i<recs.length;i++){
      var added=recs[i].addedNodes;
      for(var j=0;j<added.length;j++){
        var n=added[j];
        if(n.nodeType===1){
          if(n.matches&&n.matches('article.note'))patch(n);
          var arts=n.querySelectorAll?n.querySelectorAll('article.note'):[];
          for(var k=0;k<arts.length;k++)patch(arts[k]);
        }
      }
    }
  });
  mo.observe(document.documentElement,{childList:true,subtree:true});
})();
