(function(){
var btn=document.getElementById('shareFab');
var tip=document.getElementById('shareFabTip');
 
var msg=document.getElementById('shareMsg');
var msgText=document.getElementById('shareMsgText');
var msgBtn=document.getElementById('shareMsgBtn');
if(!btn)return;
var DEFAULT_TIP='分享本页';
var timer=null;
var msgTimer=null;
function showTip(text){
  if(!tip)return;
  tip.textContent=text;
  tip.classList.add('show');
  if(timer)clearTimeout(timer);
  timer=setTimeout(function(){tip.classList.remove('show');tip.textContent=DEFAULT_TIP;},1600);
}
 
var MSG_AUTO_MS=10000;
function hideMsg(){
  if(msg)msg.classList.remove('show');
  if(msgTimer){clearTimeout(msgTimer);msgTimer=null;}
}
function showMsg(text){
  if(!msg)return;
  if(msgText)msgText.textContent=text;
  msg.classList.add('show');
  if(msgTimer)clearTimeout(msgTimer);
  msgTimer=setTimeout(hideMsg,MSG_AUTO_MS);
}
if(msgBtn)msgBtn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();hideMsg();});
 
function curInfo(){
  var c=(window.__gkCurrent)?window.__gkCurrent():null;
  var anchor=(c&&c.anchor)?c.anchor:'';
  var title=(c&&c.title)?c.title:(document.title||'');
  var intro='';
  if(anchor)intro=getIntro(anchor);
  return {title:title,intro:intro,url:location.href};
}
function getIntro(anchor){
  var el=null;
  var slot=document.querySelector('.note-slot[data-anchor="'+anchor+'"]');
  if(slot){var a=slot.querySelector('article.note');if(a)el=a;}
  if(!el){var h=document.getElementById(anchor);if(h&&h.closest){el=h.closest('article');}}
  if(el){var p=el.querySelector('p');if(p){
    var cp=p.cloneNode(true);
    var refs=cp.querySelectorAll('sup.fn-ref,sup[data-term]');
    for(var i=0;i<refs.length;i++){if(refs[i].parentNode)refs[i].parentNode.removeChild(refs[i]);}
    var t=cp.textContent.replace(/\s+/g,' ').trim();
    return t.length>100?t.slice(0,100)+'……':t;
  }}
  return '';
}
 
function copyLink(silent,onDone,noBox){
  var c=curInfo();
  var text=c.title;
  if(c.intro)text+='\n'+c.intro;
  text+='\n'+c.url;
   
  var done=function(ok){if(onDone){onDone(!!ok);return;}if(!silent&&ok)showTip('复制成功');};
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){done(true);},
        function(){fallbackCopy(text,done,silent,noBox);});
    }else{
      fallbackCopy(text,done,silent,noBox);
    }
  }catch(err){done(false);}
}
function fallbackCopy(text,done,silent,noBox){
  var ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:0;left:0;width:2em;height:2em;opacity:0;border:0;padding:0;';
  document.body.appendChild(ta);
  ta.focus();ta.select();
  try{ta.setSelectionRange(0,text.length);}catch(e){}
  var ok=false;
  try{ok=document.execCommand('copy');}catch(e){ok=false;}
   
  document.body.removeChild(ta);
  done(!!ok);
}
 
function share(){
  var c=curInfo();
  var title=c.title||'';
  var body=(c.intro||title);
   
   
  var afterCopy=function(ok){
    if(ok){showTip('分享内容已复制');}
    else{showTip('复制分享内容失败');}
  };
   
  var data={title:title,text:body,url:c.url};
  var hasShare=false;
  try{
    if(typeof navigator.canShare==='function'){
      hasShare = navigator.canShare(data) && (typeof navigator.share==='function');
    }else{
      hasShare = (typeof navigator.share==='function');
    }
  }catch(e){hasShare=false;}
  if(hasShare){
     
    var panelShown=false;
    try{window.addEventListener('blur',function(){panelShown=true;});}catch(e){}
    try{document.addEventListener('visibilitychange',function(){if(document.hidden)panelShown=true;});}catch(e){}
     
    var focusTimer=null;
    try{focusTimer=setInterval(function(){if(document.hasFocus&&!document.hasFocus())panelShown=true;},100);}catch(e){}
    var p=null;
    try{p=navigator.share({title:title,text:body,url:c.url});}catch(e){p=null;}
    if(p&&p.then){
      var settled=false;
      var DETECT_MS=2000;
      var stopFocus=function(){if(focusTimer){clearInterval(focusTimer);focusTimer=null;}};
      var onShareOk=function(){
        if(settled)return;settled=true;
        var t0=Date.now();
        var decide=function(){
          if(panelShown){
             
            stopFocus();copyLink(true,afterCopy,true);
          }else if(Date.now()-t0>=DETECT_MS){
             
            stopFocus();copyLink(true,afterCopy,false);
          }else{setTimeout(decide,100);}
        };
        setTimeout(decide,120);
      };
      var onShareFail=function(){
        if(settled)return;settled=true;stopFocus();
        copyLink(true,afterCopy,false);    
      };
      p.then(onShareOk,
            function(err){
              if(err&&err.name==='AbortError'){settled=true;stopFocus();return;}
              onShareFail();
            });
      setTimeout(function(){
        if(!settled)onShareFail();
      },DETECT_MS+300);
      return;
    }
  }
   
  copyLink(true,afterCopy,false);
}
btn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();share();});
})();
