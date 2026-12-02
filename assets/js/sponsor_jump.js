(function(){
 
var pend=(location.hash==='#sponsor');
function jumpSponsor(){var t=document.getElementById('sponsor');if(t)t.scrollIntoView();}
var sp=document.getElementById('bmSponsor');
if(sp)sp.addEventListener('click',function(e){if(!document.getElementById('sponsor')){e.preventDefault();pend=true;}});
function sponsorReady(){if(pend)setTimeout(jumpSponsor,30);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',sponsorReady);}else{sponsorReady();}
var b=document.getElementById('bmToggle'),p=document.getElementById('bmPanel');
if(!b||!p)return;
if(!(window.matchMedia&&window.matchMedia('print').matches)){b.style.display='';p.style.display='';}
function s(o){
  if(o){p.classList.remove('collapsed');document.body.classList.add('with-bookmarks');}
  else{p.classList.add('collapsed');document.body.classList.remove('with-bookmarks');}
  try{localStorage.setItem('bm_open',o?'1':'0');}catch(e){}
}
var v;try{v=localStorage.getItem('bm_open');}catch(e){}
s(v==='1');
b.addEventListener('click',function(){s(p.classList.contains('collapsed'));});
 
document.addEventListener('click',function(e){
  if(p.classList.contains('collapsed'))return;
  var t=e.target;
  if(t&&t.closest&&(t.closest('#bmPanel')||t.closest('#bmToggle')))return;
  s(false);
});
document.addEventListener('keydown',function(e){
  if((e.ctrlKey||e.metaKey)&&(e.key==='b'||e.key==='B')){e.preventDefault();s(p.classList.contains('collapsed'));}
  if(e.key==='Escape'&&!p.classList.contains('collapsed')){s(false);}
});
var KEY='bm_nodes_v2';
var parents=[].slice.call(p.querySelectorAll('li.bm-parent'));
var curA=null; 
function save(){try{localStorage.setItem(KEY,JSON.stringify(parents.filter(function(li){return li.classList.contains('open');}).map(function(li){return li.dataset.k;})));}catch(e){}}
var raw=null;try{raw=localStorage.getItem(KEY);}catch(e){}
if(raw!==null){var set={};try{JSON.parse(raw).forEach(function(k){set[k]=1;});}catch(e){}
  parents.forEach(function(li){if(set[li.dataset.k])li.classList.add('open');});}
function setAll(open){parents.forEach(function(li){if(open)li.classList.add('open');else li.classList.remove('open');});save();}
var tt=document.getElementById('bmToggleAll');
if(tt)tt.addEventListener('click',function(e){if(e)e.stopPropagation();var allOpen=true;for(var i=0;i<parents.length;i++){if(!parents[i].classList.contains('open')){allOpen=false;break;}}setAll(!allOpen);});
p.addEventListener('click',function(e){
  var c=e.target.closest?e.target.closest('.bm-caret'):null;
  if(c){var li=c.closest?c.closest('li'):null;if(li){li.classList.toggle('open');save();}e.stopPropagation();return;}
  var a=e.target.closest?e.target.closest('a'):(e.target.tagName==='A'?e.target:null);
  if(a){if(curA)curA.classList.remove('current');
    curA=(a.id!=='bmSponsor')?a:null;if(curA)curA.classList.add('current');s(false);}
});
 
p.addEventListener('wheel',function(e){
  if(p.classList.contains('collapsed'))return;
  var up=p.scrollTop>0;
  var down=p.scrollTop+p.clientHeight<p.scrollHeight-1;
  var dy=e.deltaY;
  if((dy>0&&!down)||(dy<0&&!up)){e.preventDefault();}
},{passive:false});
})();
