(function(){
  var K="gkReadSettings";
  var FM=globalThis.__GK_FM__||{};
  var html=document.documentElement;
  var fab=document.getElementById("settingsFab"),
      panel=document.getElementById("settingsPanel");
  var THEMES=["default","night","eye","paper","porcelain","ink"],
      SIZES=["min","small","normal","large","max","xl","xxl","xxxl","xxxxl","xxxxxl"],
      FONTS=["default","mashan","zhimang","kuai","uoqm","notosanstc","notosans","notosanshk","wenkai","marker","hei","xiaowei"];
   
  var FONT_CSS_URL="assets/fonts/fonts.css?v=2.2.5-11291905",
      FONT_CSS_LOADED=false,FONT_CSS_PENDING=[];
  function ensureFontCss(cb){
    if(FONT_CSS_LOADED){if(cb){cb();}return;}
    if(cb){FONT_CSS_PENDING.push(cb);}
    var l=document.querySelector("link[data-gk-fonts-css]");
    if(l){return;}
    l=document.createElement("link");
    l.rel="stylesheet";l.href=FONT_CSS_URL;
    l.setAttribute("data-gk-fonts-css","1");
    l.onload=function(){
      FONT_CSS_LOADED=true;
      for(var i=0;i<FONT_CSS_PENDING.length;i++){try{FONT_CSS_PENDING[i]();}catch(e){}}
      FONT_CSS_PENDING=[];
    };
    document.head.appendChild(l);
  }
   
  var INK_CSS_URL="assets/theme/theme-ink.css?v=2.2.5-11291905";
  function syncInkCss(on){
    var l=document.querySelector("link[data-gk-ink-css]");
    if(on&&!l){
      l=document.createElement("link");
      l.rel="stylesheet";l.href=INK_CSS_URL;
      l.setAttribute("data-gk-ink-css","1");
      document.head.appendChild(l);
    }else if(!on&&l){l.parentNode.removeChild(l);}
  }
  function get(k,def){var v;try{v=localStorage.getItem(K);}catch(e){}
    if(!v){return def;}
    try{v=JSON.parse(v);}catch(e){v=null;}
    return (v&&typeof v==="object"&&typeof v[k]!=="undefined")?v[k]:def;}
  var st={theme:get("theme","default"),size:get("size","normal"),font:get("font","default")};
  function save(){try{localStorage.setItem(K,JSON.stringify(st));}catch(e){}}
  function sync(group,on){
    var g=panel.querySelectorAll("[data-gk-group='"+group+"']");
    for(var i=0;i<g.length;i++){g[i].classList.toggle("is-on",g[i].getAttribute("data-gk-"+group)===on);}
  }
  function apply(){
    html.setAttribute("data-gk-theme",st.theme);
    syncInkCss(st.theme==="ink");    
    html.setAttribute("data-gk-size",st.size);
    var f=st.font;
    if(f!=="default"&&!isReady(f)){f="default";}    
    if(f==="default"){
      html.removeAttribute("data-gk-font");
      try{html.style.removeProperty("--gk-ff");}catch(e){}
    }else{
       
      var fk=f;
      ensureFontCss(function(){
        html.setAttribute("data-gk-font",fk);
        try{html.style.setProperty("--gk-ff",FM[fk]);}catch(e){}
      });
    }
    sync("theme",st.theme);sync("size",st.size);sync("font",f);
  }
   
  var FMFONT=null,FONTS_LOADING=null;
  var FRKEY="gkFontsReady";
  function getReady(){var r={};try{r=JSON.parse(localStorage.getItem(FRKEY)||"{}")||{};}catch(e){r={};}return r;}
  function setReady(key){var r=getReady();r[key]=1;try{localStorage.setItem(FRKEY,JSON.stringify(r));}catch(e){}}
  function isReady(key){if(!key||key==="default"){return true;}return !!getReady()[key];}
   
  var fpWrap=document.getElementById("fontProgress"),
      fpFill=document.getElementById("fontProgressFill"),
      fpNum=document.getElementById("fontProgressNum");
  function fpShow(){
    if(fpWrap){fpWrap.hidden=false;}
    if(fpFill){fpFill.style.width="0%";}
    if(fpNum){fpNum.textContent="";}
  }
  function fpSet(ratio,text){
    if(fpFill){fpFill.style.width=(ratio*100).toFixed(1)+"%";}
    if(fpNum&&text){fpNum.textContent=text;}
  }
  function fpHide(){if(fpWrap){fpWrap.hidden=true;}}
   
  var toastWrap=document.getElementById("fontToast"),
      toastMsg=document.getElementById("fontToastMsg"),toastTimer=null;
  function showToast(msg){
    if(!toastWrap||!toastMsg){return;}
    toastMsg.textContent=msg;
    toastWrap.hidden=false;
    toastWrap.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){
      toastWrap.classList.remove("show");
      toastTimer=setTimeout(function(){if(toastWrap){toastWrap.hidden=true;}},260);
    },3000);
  }
   
  window.__gkShowToast=showToast;
   
  function markFontReady(key){
    if(!panel||!key){return;}
    var bs=panel.querySelectorAll("[data-gk-font='"+key+"']");
    for(var i=0;i<bs.length;i++){bs[i].classList.add("font-ready");}
  }
   
  function fontManifest(cb){
    if(FMFONT){cb(FMFONT);return;}
    var s=document.createElement("script");
    s.src="assets/fonts/manifest.js?v=2.2.5-11291905";
    s.onload=function(){FMFONT=window.GK_FONTS_MANIFEST||{};cb(FMFONT);};
    s.onerror=function(){FMFONT={};cb(FMFONT);};
    document.head.appendChild(s);
  }
   
  function downloadFont(key,onDone){
    if(!key||key==="default"||isReady(key)||FONTS_LOADING){return;}
    FONTS_LOADING=key;
    fontManifest(function(MF){
      var e=MF[key];
      if(!e||!e.files||!e.files.length){FONTS_LOADING=null;return;}
      var total=e.total||0,n=e.files.length,received=0,done=0,failed=0;
      fpShow();
      fpSet(0,"0%（约 "+(total/1048576).toFixed(1)+" MB）");
      e.files.forEach(function(u,k){
        fetch(u).then(function(r){
          if(!r.ok){throw new Error("http"+r.status);}
          return r.arrayBuffer();
        }).then(function(buf){
          received+=(e.sizes&&e.sizes[k])||buf.byteLength;done++;
          var p=total?Math.min(1,received/total):Math.min(1,done/n);
          fpSet(p,(p*100).toFixed(0)+"%");
          if(done+failed===n){finish();}
        }).catch(function(){
          failed++;
          if(done+failed===n){finish();}
        });
      });
      function finish(){
        FONTS_LOADING=null;
        setReady(key);markFontReady(key);
        if(failed){fpSet(1,failed+" 个分片未取到，按需补齐");}
        else{fpSet(1,"下载完成");}
        setTimeout(fpHide,1200);
        if(onDone){onDone(failed);}
      }
    });
  }
  function hide(){
    if(panel){panel.classList.remove("open");}
    var tip=document.getElementById("settingsFabTip");
    if(tip){tip.hidden=true;}
    if(fab){fab.setAttribute("aria-expanded","false");}
    if(window.__gkSyncFabLock){window.__gkSyncFabLock();}
  }
  function show(){if(panel){panel.classList.add("open");}if(fab){fab.setAttribute("aria-expanded","true");}if(window.__gkPanelsExclusive){window.__gkPanelsExclusive("settingsPanel");}if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
  window.__gkSettingsHide=hide;window.__gkSettingsShow=show;
   
  window.__gkPanelsExclusive=function(exceptId){
    var m={settingsPanel:"__gkSettingsHide",searchPanel:"__gkSearchClose",rhPanel:"__gkRHClose",ttsPanel:"__gkTtsClose"};
    for(var k in m){
      if(k===exceptId)continue;
      var f=window[m[k]];
      if(typeof f==="function"){try{f();}catch(e){}}
    }
  };
   
  window.__gkSyncFabLock=function(){
    var b=document.body;if(!b){return;}
    b.classList.remove("gk-fab-hide","gk-fab-hide-rh","gk-fab-hide-tts");
    var p=null;
    if(document.querySelector(".settings-panel.open")){p="settings";}
    else if(document.querySelector(".search-panel.open")){p="search";}
    else if(document.querySelector(".rh-panel.open")){p="rh";}
    else if(document.querySelector(".tts-panel.open")){p="tts";}
    if(p==="settings"||p==="search"){b.classList.add("gk-fab-hide");}
    else if(p==="rh"){b.classList.add("gk-fab-hide-rh");}
    else if(p==="tts"){b.classList.add("gk-fab-hide-tts");}
  };
  (function(){
    var els=[].slice.call(document.querySelectorAll(".settings-panel,.search-panel,.rh-panel,.tts-panel"));
    var mo=new MutationObserver(window.__gkSyncFabLock);
    for(var i=0;i<els.length;i++){mo.observe(els[i],{attributes:true,attributeFilter:["class"]});}
    window.__gkSyncFabLock();
  })();
  if(fab){fab.addEventListener("click",function(e){
    e.preventDefault();e.stopPropagation();
    if(panel&&panel.classList.contains("open")){hide();}else{show();}
  });}
  if(panel){panel.addEventListener("click",function(e){
    var d=e.target.closest?e.target.closest("[data-gk-theme],[data-gk-size],[data-gk-font]"):null;
    if(!d){return;}
    e.stopPropagation();
    var g=d.getAttribute("data-gk-group");
    var v=(g==="theme")?d.getAttribute("data-gk-theme")
        :(g==="size"?d.getAttribute("data-gk-size"):d.getAttribute("data-gk-font"));
    if(g==="theme"){st.theme=v;apply();save();return;}
    if(g==="size"){st.size=v;apply();save();return;}
     
    if(isReady(v)){st.font=v;apply();save();return;}
    if(FONTS_LOADING){showToast("字体正在下载中，请稍候…");return;}
    var fname=d.getAttribute("title")||v;
    var prevFont=st.font;    
    downloadFont(v,function(failed){
       
      if(st.font===prevFont){st.font=v;apply();save();}
      showToast(failed?("「"+fname+"」下载完成（"+failed+" 个分片未取到，按需补齐），已自动应用")
                      :("「"+fname+"」下载完成，已自动应用"));
    });
  });}
   
  var resetBtn=document.getElementById("settingsReset");
  if(resetBtn){resetBtn.addEventListener("click",function(e){
    e.preventDefault();e.stopPropagation();
    st.theme="default";st.size="normal";st.font="default";
    apply();save();
    showToast("已恢复默认阅读设置");
  });}
  var closeBtn=document.getElementById("settingsClose");
  if(closeBtn){closeBtn.addEventListener("click",function(e){
    e.preventDefault();e.stopPropagation();hide();
  });}
   
  document.addEventListener("click",function(e){
    if(!panel||!panel.classList.contains("open")){return;}
    var t=e.target;
    if(panel.contains(t)||(fab&&fab.contains(t))){return;}
    hide();
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&panel&&panel.classList.contains("open")){hide();}
  });
  window.__gkApplySettings=apply;
  apply();
   
  for(var i=0;i<FONTS.length;i++){if(isReady(FONTS[i])){markFontReady(FONTS[i]);}}
})();
