(function(){
   
  var LONG=500, ON=false, downT=0;
   
  var EX='a,button,input,textarea,select,label,summary,details,'
      +'[contenteditable="true"],[role="button"],[role="link"],[tabindex],'
      +'[onclick],[onmousedown],[onpointerdown],[ontouchstart],[draggable="true"],'
      +'.bookmarks-toggle,.bookmarks-panel,.prev-next-wrap,.pn-btn,.pn-tip,'
      +'.search-fab,.share-fab,.rh-fab,.settings-fab,.feedback-fab-wrap,'
      +'.search-panel,.share-msg,.rh-panel,.rh-catcher,.feedback-wx-card,'
      +'.settings-panel,.search-fab-tip,.share-fab-tip,.rh-fab-tip,.feedback-fab-tip,'
      +'.settings-fab-tip,.tts-fab,.tts-panel,.tts-fab-tip,'
      +'.toc-row,.toc-caret,.toc-toggle-btn,.fn-ref,.gt-t,.gt-c,.glossary-tooltip';
  function excl(t){return !!(t&&t.closest&&t.closest(EX));}
  function toggle(){ON=!ON;document.body.classList.toggle('clean-screen',ON);}
  function markDown(){downT=Date.now();}
  function onClick(e){
    if(excl(e.target))return;           
    if(Date.now()-downT>LONG)return;    
    toggle();
  }
  if(window.PointerEvent){
    document.addEventListener('pointerdown',markDown,true);
  }else{
    document.addEventListener('touchstart',markDown,true);
    document.addEventListener('mousedown',markDown,true);
  }
  document.addEventListener('click',onClick,true);
})();
