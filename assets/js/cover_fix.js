(function(){
var NATIVE_W=793.7, RATIO=297/210;
function fixCover(){
  var screenMode=window.matchMedia?window.matchMedia('screen').matches:true;
  var cps=document.querySelectorAll('.cover-page');
  for(var i=0;i<cps.length;i++){
    var el=cps[i];
    var frame=el.parentNode&&el.parentNode.classList&&
              el.parentNode.classList.contains('cover-frame')?el.parentNode:null;
    if(frame&&screenMode){
      frame.classList.add('ready');    
      var fw=frame.clientWidth;
      if(!fw)continue;
      el.style.setProperty('--fw',NATIVE_W+'px');
      el.style.setProperty('--cs',fw/NATIVE_W);
      el.style.height=(NATIVE_W*RATIO)+'px';
      frame.style.height=(NATIVE_W*RATIO*fw/NATIVE_W)+'px';
      continue;
    }
    var w=el.offsetWidth;
    if(!w)continue;
    el.style.setProperty('--fw',w+'px');
    var need=w*RATIO;
    el.style.height=need+'px';
    var ov=el.querySelector('.cover-overlay');
    if(ov&&ov.scrollHeight>need+1){el.style.height=ov.scrollHeight+'px';}
  }
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',fixCover);}
else{fixCover();}
window.addEventListener('load',fixCover);
window.addEventListener('resize',fixCover);
})();
