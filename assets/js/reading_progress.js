(function(){
  function api(){return window.gkRH||null;}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function fmt(ts){var d=new Date(ts||Date.now());function p(n){return (n<10?'0':'')+n;}return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}
  var fab=document.getElementById('rhFab'),panel=document.getElementById('rhPanel'),list=document.getElementById('rhList'),clearBtn=document.getElementById('rhClear');
  function render(){
    var a=api(); if(!a){return;}
    var arr=a.getRH();
    if(!arr.length){list.innerHTML='<li class="rh-empty">暂无阅读记录，读过的内容会显示在这里</li>';return;}
    var h=[];
    for(var i=0;i<arr.length;i++){
      var rec=arr[i];
      var title=esc(rec.title||'(未命名)');
      var an=esc(rec.anchor||'');
      h.push('<li class="rh-item">'
        +'<button type="button" class="rh-main" data-a="'+an+'" title="'+title+'">'
        +'<span class="rh-title">'+title+'</span>'
        +'<span class="rh-time">'+fmt(rec.ts)+'</span>'
        +'</button>'
        +'<button type="button" class="rh-del" data-a="'+an+'" aria-label="删除阅读记录 '+title+'">&times;</button>'
        +'</li>');
    }
    list.innerHTML=h.join('');
  }
  function recByAnchor(an){var a=api();if(!a)return null;var arr=a.getRH();for(var i=0;i<arr.length;i++){if(arr[i].anchor===an)return arr[i];}return null;}
  function openRec(an){var a=api();if(!a)return;var rec=recByAnchor(an);if(!rec)return;closePanel();try{a.restoreReading(rec);}catch(e){}}
  function removeRec(an){var a=api();if(!a)return;var arr=a.getRH();for(var i=0;i<arr.length;i++){if(arr[i].anchor===an){arr.splice(i,1);break;}}a.persistRH();render();}
  function clearAll(){var a=api();if(!a)return;a.getRH().length=0;a.persistRH();render();}
   
  function _hideOthers(hide){
    var ids=['searchFab','shareFab','settingsFab'];
    for(var i=0;i<ids.length;i++){var el=document.getElementById(ids[i]);if(el)el.style.display=hide?'none':'';}
    var sels=['.search-fab-tip','.share-fab-tip','.share-msg','.settings-fab-tip',
              '.settings-panel'];
    for(var j=0;j<sels.length;j++){var e=document.querySelector(sels[j]);if(e)e.style.display=hide?'none':'';}
    if(typeof window.__gkSettingsHide==='function'&&hide){window.__gkSettingsHide();}
  }
  function openPanel(){render();panel.classList.add('open');fab.setAttribute('aria-expanded','true');_hideOthers(true);if(window.__gkPanelsExclusive){window.__gkPanelsExclusive('rhPanel');}if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
   
  window.__gkRHRefresh=function(){
    try{if(panel&&panel.classList.contains('open'))render();}catch(e){}
  };
  function closePanel(){panel.classList.remove('open');fab.setAttribute('aria-expanded','false');_hideOthers(false);if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
  window.__gkRHClose=closePanel;
  function toggle(){if(panel.classList.contains('open'))closePanel();else openPanel();}
  if(fab)fab.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();toggle();});
   
  document.addEventListener('click',function(e){
    if(!panel.classList.contains('open'))return;
    var t=e.target;
    if(panel.contains(t)||(fab&&fab.contains(t)))return;
    closePanel();
  });
  if(clearBtn)clearBtn.addEventListener('click',function(e){e.stopPropagation();clearAll();});
  if(list)list.addEventListener('click',function(e){
    var d=e.target.closest?e.target.closest('[data-a]'):null;if(!d)return;
    var an=d.getAttribute('data-a');
    if(d.classList.contains('rh-del')){removeRec(an);e.stopPropagation();return;}
    openRec(an);e.stopPropagation();
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&panel.classList.contains('open'))closePanel();});
})();
