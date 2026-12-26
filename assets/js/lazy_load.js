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
   
    /* 2026-12-06 修复「目录中词条项目无法点击跳转」：
     锚点可能位于尚未懒加载的片段内部（如词条 #term-1 在 note-glossary 片段里）。
     此时 getElementById 拿不到，原实现 return false 让委托层放行原生 hash 导航，
     而目标元素根本不在 DOM —— 表现就是点了没反应。
     按目录树的父子关系向上找：目录里词条项嵌在「附录 高报词条」节点下，
     该节点在正文中的紧接兄弟正是承载词条内容的 note-slot。
     定位到 slot 后走统一的懒加载 → 等 data-ready → 再滚到真正锚点。 */
  function findSlot(id){
    var el=document.getElementById(id);
    if(el){var s0=el.closest?el.closest('.note-slot'):null;if(s0)return s0;}
    if(!/^[a-zA-Z0-9_-]+$/.test(id))return null;
    var a=document.querySelector('#tocList a[href="#'+id+'"]')||
        document.querySelector('#bmPanel a[href="#'+id+'"]');
    var li=a&&a.closest?a.closest('li'):null;
    while(li){
      var k=li.getAttribute?li.getAttribute('data-k'):null;
      if(k){
        var t=document.getElementById(k);
        if(t){
          var s1=t.closest?t.closest('.note-slot'):null;
          if(s1)return s1;
          var cur=t,up=0;
          while(cur&&up<4){
            var nx=cur,n=0;
            while(nx&&n<6){
              nx=nx.nextElementSibling;
              if(!nx)break;
              if(nx.classList&&nx.classList.contains('note-slot'))return nx;
              var ins=nx.querySelector?nx.querySelector('.note-slot'):null;
              if(ins)return ins;
              n++;
            }
            up++;
            cur=(cur.parentElement&&cur.parentElement!==document.body)?cur.parentElement:null;
          }
        }
      }
      var p=li.parentElement;
      li=p&&p.closest?p.closest('li'):null;
    }
    return null;
  }
/* ===== v3.0.8：跳转落点回稳 =====
     滚动到文档深处时，上方懒加载片段会陆续注入、把目标往下顶；
     静态结构目标（part_thanks / part_acknowledge）没有 slot 可等 data-ready，
     同步 scrollIntoView 之后落点就偏了。这里跳转后延时补滚两次，
     并用 __gkProgScrollUntil / __gkUserScrollAt 区分程序滚动与用户手动滚动，
     用户一旦自己滚过就不再干预。 ===== */
window.__gkProgScrollUntil=0;
window.__gkUserScrollAt=0;
/* 不把 scroll 事件当用户脉冲：注入正文时的锚定调整与程序滚动也会触发它，
   误判会让回稳循环提前退出（part_acknowledge 被顶到 top=48031 再没人拉回）。
   用户脉冲只认真实输入事件，见下方 wheel/touchmove/mousedown/keydown 监听。 */
['wheel','touchmove','mousedown','keydown'].forEach(function(ev){
  document.addEventListener(ev,function(){
    window.__gkUserScrollAt=(window.performance&&performance.now)?performance.now():Date.now();
  },true);
});
function _scrollToEl(tg){
  try{
    window.__gkProgScrollUntil=((window.performance&&performance.now)?performance.now():Date.now())+600;
    /* 临时切 auto 再还原：smooth 动画沿途扫过懒加载片段会撑高文档、把目标顶出视口 */
    var _h=document.documentElement,_ob=_h?_h.style.scrollBehavior:'';
    if(_h)_h.style.scrollBehavior='auto';
    try{tg.scrollIntoView({block:'start'});}catch(e){}
    if(_h)_h.style.scrollBehavior=_ob;
  }catch(e){}
}
function _resettle(tg){
var _jt=(window.performance&&performance.now)?performance.now():Date.now();
var _t0=_jt,_stable=0;
var _tick=function(){
  var _now=(window.performance&&performance.now)?performance.now():Date.now();
  try{
    if(!tg||!tg.isConnected){_stable=99;return;}
    if((window.__gkUserScrollAt||0)>_jt){_stable=99;return;}
    var r=tg.getBoundingClientRect();
    /* 已完全在视口内：顶部贴不满（贴近文档末尾）或已落定，都不再干预 */
    if(r.top>=-2&&r.top<=(window.innerHeight||document.documentElement.clientHeight))
      {_stable++;if(_stable>=4||_now-_t0>1200)return;}
    else if(Math.abs(r.top)>2)_scrollToEl(tg);
    _stable=0;
  }catch(e){}
  if(_stable>=99||_now-_t0>6000)return;
  setTimeout(_tick,150);
};
setTimeout(_tick,220);
}
function go(h,kw){
     
    window.__gkSearchLock="";window.__gkSearchArmed=false;
    var id=h.replace(/^#/,'');
    var slot=document.querySelector('.note-slot[data-anchor="'+id+'"]')||findSlot(id);
    if(!slot){
       
      var tg=document.getElementById(id);
      if(!tg)return false;
      _scrollToEl(tg);
      _resettle(tg);
       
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
        _scrollToEl(tg);
        _resettle(tg);
         
        window.__gkJumpLock=id;
         
        requestAnimationFrame(function(){
          var r=tg.getBoundingClientRect();
          if(Math.abs(r.top)>2){window.__gkProgScrollUntil=(window.performance&&performance.now)?performance.now()+600:Date.now()+600;window.scrollBy(0,r.top);}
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
  var _gkInitHash=(window.__gkInitHash||location.hash||'').replace(/^#/,'');if(_gkInitHash.length>1)go('#'+_gkInitHash,'');
   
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
  var BTN='<button class="gk-tts-title-btn" type="button" data-anchor="{a}" data-htip="朗读本篇" aria-label="朗读本篇">'+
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


/* ===== v5.0.4 院校标题图标气泡提示（替代 title，视口自适应） ===== */
(function(){
  var HTIP=null, hcur=null;
  function ensure(){ if(HTIP)return; HTIP=document.createElement('div');
    HTIP.className='g-htip'; HTIP.setAttribute('role','tooltip');
    HTIP.setAttribute('aria-hidden','true'); document.body.appendChild(HTIP); }
  function show(el){
    var txt=el.getAttribute('data-htip'); if(!txt)return; ensure();
    HTIP.textContent=txt; HTIP.classList.add('show'); HTIP.style.visibility='hidden';
    var w=HTIP.offsetWidth, h=HTIP.offsetHeight, r=el.getBoundingClientRect(), gap=8;
    var x=r.left+r.width/2-w/2, below=false, y=r.top-h-gap;
    if(x<6)x=6; if(x+w>window.innerWidth-6)x=window.innerWidth-w-6;
    if(y<6){ y=r.bottom+gap; below=true; }
    HTIP.classList.toggle('below',below);
    HTIP.style.left=Math.round(x)+'px'; HTIP.style.top=Math.round(y)+'px';
    HTIP.style.visibility=''; hcur=el;
  }
  function hide(){ if(!HTIP)return; hcur=null; HTIP.classList.remove('show');
    HTIP.setAttribute('aria-hidden','true'); HTIP.style.visibility=''; }
  function find(e){ return e.target&&e.target.closest?e.target.closest('[data-htip]'):null; }
  document.addEventListener('mouseover',function(e){ var el=find(e); if(el&&el!==hcur)show(el); });
  document.addEventListener('mouseout',function(e){ var el=find(e);
    if(el&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('[data-htip]')===el))hide(); });
  document.addEventListener('focusin',function(e){ var el=find(e); if(el)show(el); });
  document.addEventListener('focusout',function(e){ var el=find(e); if(el)hide(); });
  document.addEventListener('click',function(e){ if(!find(e))hide(); });
  window.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
})();
