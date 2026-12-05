(function(){
  var fab=document.getElementById('ttsFab'),tip=document.getElementById('ttsFabTip'),
      panel=document.getElementById('ttsPanel'),close=document.getElementById('ttsClose'),
      statusEl=document.getElementById('ttsStatus'),playBtn=document.getElementById('ttsPlay'),
      stopBtn=document.getElementById('ttsStop'),rateSel=document.getElementById('ttsRate'),
      voiceSel=document.getElementById('ttsVoice'),nextChk=document.getElementById('ttsNext'),
      loopChk=document.getElementById('ttsLoop'),
      skipTableChk=document.getElementById('ttsSkipTable'),
      skipGlossChk=document.getElementById('ttsSkipGloss'),
      cursorBtn=document.getElementById('ttsCursor'),warnEl=document.getElementById('ttsWarn'),
      voiceTip=document.getElementById('ttsVoiceTip'),
      playTextEl=document.getElementById('ttsPlayText'),
      playerEl=document.getElementById('ttsPlayer'),tpPlay=document.getElementById('tpPlay'),
      tpStop=document.getElementById('tpStop'),tpPrev=document.getElementById('tpPrev'),
      tpNext=document.getElementById('tpNext'),tpVol=document.getElementById('tpVol'),
      tpProgress=document.getElementById('tpProgress'),tpProgBubble=document.getElementById('tpProgressBubble'),
      tpSentPrev=document.getElementById('tpSentPrev'),tpSentNext=document.getElementById('tpSentNext');
  var syn=(window.speechSynthesis)?window.speechSynthesis:null;
  var voicesChangedFired=false;
   
  var tpTtsBtn=document.getElementById('tpTts'),tpTtsBase=null;
   
  function setTip(root,text){
    if(!root)return;
    var t=root.querySelector('.tp-tip');
    if(t&&t.textContent!==text)t.textContent=text;
  }
   
  // 2026-12-01 提升到主作用域：浏览器不支持的判定在点击时也可能用到
  function showTtsWarn(){
    if(document.getElementById('gkTtsWarnMask'))return;
    var mask=document.createElement('div');mask.id='gkTtsWarnMask';mask.className='read-history-mask';
    var card=document.createElement('div');card.className='read-history-card';
    var wt=document.createElement('div');wt.className='rh-title';wt.textContent='友情提示';
    var wb=document.createElement('div');wb.className='rh-body';
    wb.textContent='当前浏览器不支持语音朗读，请使用edge或其它支持语音朗读的浏览器。';
    var act=document.createElement('div');act.className='rh-actions';
    var no=document.createElement('button');no.type='button';no.className='rh-btn rh-no';no.textContent='关闭';
    var yes=document.createElement('button');yes.type='button';yes.className='rh-btn rh-yes';yes.textContent='我知道了';
    function closeWarn(){var m=document.getElementById('gkTtsWarnMask');if(m&&m.parentNode)m.parentNode.removeChild(m);}
    no.addEventListener('click',closeWarn);
    yes.addEventListener('click',closeWarn);
    act.appendChild(no);act.appendChild(yes);
    card.appendChild(wt);card.appendChild(wb);card.appendChild(act);
    mask.appendChild(card);
    (document.body||document.documentElement).appendChild(mask);
  }

  if(!syn){
    // 2026-12-01 用户定：浏览器不支持语音朗读时，三个入口（右侧浮动朗读按钮 / 标题后
    // 播放按钮 / 光标浮动按钮）点击都要弹出「友情提示」框，样式复用阅读历史弹窗
    // （read-history-mask / read-history-card），不再只是禁用按钮。
    if(tpTtsBtn){tpTtsBtn.disabled=true;setTip(tpTtsBtn,'当前浏览器不支持语音朗读');}
    if(panel)panel.classList.remove('open');
    if(fab){
      fab.removeAttribute('disabled');fab.removeAttribute('aria-disabled');
      fab.addEventListener('click',function(e){
        e.preventDefault();e.stopPropagation();showTtsWarn();
      });
      // 2026-12-01 用户定：悬停即刷新气泡提示（浏览器不支持 → 友好文案）
      if(tip){
        fab.addEventListener('mouseenter',function(){tip.textContent='当前浏览器不支持语音朗读';tip.classList.add('show');});
        fab.addEventListener('focus',function(){tip.textContent='当前浏览器不支持语音朗读';tip.classList.add('show');});
        fab.addEventListener('mouseleave',function(){tip.classList.remove('show');});
        fab.addEventListener('blur',function(){tip.classList.remove('show');});
      }
    }
    document.addEventListener('click',function(e){
      var t=(e.target&&e.target.closest)?e.target.closest('.gk-tts-title-btn'):null;
      if(!t)return;
      e.preventDefault();e.stopPropagation();showTtsWarn();
    },true);
    document.addEventListener('click',function(e){
      var t=(e.target&&e.target.closest)?e.target.closest('.tts-caret-read'):null;
      if(!t)return;
      e.preventDefault();e.stopPropagation();showTtsWarn();
    },true);
    if(window.__gkSyncFabLock){window.__gkSyncFabLock();}
    return;
  }
  if(!fab||!panel)return;
   
  var HL=null;try{if(window.CSS&&CSS.highlights&&window.Highlight)HL=CSS.highlights;}catch(e){HL=null;}
  var voices=[],zhVoices=[],chosenVoice=null,chosenPitch=1,chosenVol=1,rate=1,batchId=0,
      curVoiceName='';   
      sentences=[],queue=[],curIdx=0,queueTotal=0,
      speaking=false,paused=false,finished=true,
      playerWasShown=false,
      hlRanges=null,hlBlock=null,
      firstStartTimer=null,firstStarted=false;   
   
  var errStreak=0,lastErr='';
   
  var playerStay=false;
   
  var anyStarted=false;
   
  var TVKEY='gkDefVoice';
   
  var TVOLKEY='gkDefVol';
   
  var TRATEKEY='gkDefRate';
   
  var TNEXTKEY='gkDefNext';
   
  var TLOOPKEY='gkDefLoop';
   
  var TSKIPTABLEKEY='gkDefSkipTable';
  var TSKIPGLOSSKEY='gkDefSkipGloss';
   
  var LONG_TABLE_MIN_ROWS=3;
  var LONG_TABLE_MIN_COLS=3;
  function isLongTable(tbl){
    if(!tbl)return false;
    var rows=tbl.querySelectorAll('tr'),i,maxc=0,dataRows=0;
    for(i=0;i<rows.length;i++){
      var _cells=rows[i].cells,
          _head=!!(rows[i].parentNode&&rows[i].parentNode.nodeName==='THEAD'),
          _c0;
      if(!_head)_c0=_cells&&_cells.length?_cells[0]:null;
      if(_c0&&_c0.nodeName==='TH')_head=true;    
      if(_cells&&_cells.length>maxc)maxc=_cells.length;
      if(!_head)dataRows++;
      if(dataRows>LONG_TABLE_MIN_ROWS||maxc>LONG_TABLE_MIN_COLS)return true;
    }
    return false;
  }
   
  try{localStorage.removeItem('gkDefDeadVoices');}catch(e){}
   
  try{Object.defineProperty(window,'gkTtsState',{value:function(){return {voice:chosenVoice?(chosenVoice.name||''):'',pitch:chosenPitch,rate:rate,speaking:speaking};},configurable:true});}catch(e){}
  function escHtml(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
   
   
  var VOICE_MAP=[
    {re:/xiaoxiao/i,  cn:'晓晓',  g:'女'},
    {re:/yunxi/i,     cn:'云希',  g:'男'},
    {re:/huihui/i,    cn:'慧慧',  g:'女'},
    {re:/yaoyao/i,    cn:'瑶瑶',  g:'女'},
    {re:/kangkang/i,  cn:'康康',  g:'男'},
    {re:/yunyang/i,   cn:'云扬',  g:'男'},
    {re:/meijia/i,    cn:'美佳',  g:'女'},
    {re:/xiaoyi/i,    cn:'晓伊',  g:'女'},
    {re:/yunjian/i,   cn:'云健',  g:'男'},
    {re:/yunfeng/i,   cn:'云峰',  g:'男'},
    {re:/yunxiao/i,   cn:'云霄',  g:'男'},
    {re:/xiaoxuan/i,  cn:'晓萱',  g:'女'},
    {re:/xiaozhen/i,  cn:'晓甄',  g:'女'},
    {re:/xiaorui/i,   cn:'晓睿',  g:'女'},
    {re:/xiaohan/i,   cn:'晓涵',  g:'女'},
    {re:/xiaomeng/i,  cn:'晓梦',  g:'女'},
    {re:/xiaoshuang/i,cn:'晓双',  g:'女'},
    {re:/xiaomo/i,    cn:'晓墨',  g:'女'},
    {re:/xiaoni/i,    cn:'晓妮',  g:'女'},
    {re:/xiaobei/i,   cn:'晓北',  g:'女'},
    {re:/xiaotian/i,  cn:'晓甜',  g:'女'},
    {re:/xiaoyou/i,   cn:'晓悠',  g:'女'}
  ];
   
  function voiceMeta(v){
    var nm=(v&&v.name)||'';
    for(var i=0;i<VOICE_MAP.length;i++){if(VOICE_MAP[i].re.test(nm))return VOICE_MAP[i];}
    var zh=nm.match(/[\u4e00-\u9fa5]+/);
    return {cn:zh?zh[0]:nm,g:''};
  }
  function voiceOrder(v){
    var nm=(v&&v.name)||'';
    for(var i=0;i<VOICE_MAP.length;i++){if(VOICE_MAP[i].re.test(nm))return i;}
    return 999;
  }
  function defaultVoice(){
     
    return zhVoices[0]||null;
  }
   
  function pickVoice(){
    if(!zhVoices.length)return null;
    var want=voiceSel?voiceSel.value:'',i,ret=null;
    if(want&&want.indexOf('sim:')!==0){
      for(i=0;i<zhVoices.length;i++){if(zhVoices[i].voiceURI===want)return zhVoices[i];}
    }
    return defaultVoice();
  }
   
  var voiceTipText='';
   
  var voiceTipTimer=null;
  function setVoiceTip(msg){
    if(!voiceTip)return;
    voiceTipText=msg||'';
    if(voiceTipTimer){clearTimeout(voiceTipTimer);voiceTipTimer=null;}
    if(!voiceTipText){voiceTip.hidden=true;voiceTip.textContent='';return;}
    voiceTip.hidden=false;
    voiceTip.textContent=voiceTipText;
    voiceTipTimer=setTimeout(function(){
      voiceTipTimer=null;voiceTipText='';
      voiceTip.hidden=true;voiceTip.textContent='';
    },3000);
  }
  function keepVoiceTip(){
    if(!voiceTip||!voiceTipText)return;
    voiceTip.hidden=false;
    voiceTip.textContent=voiceTipText;
  }
   
  function voiceInEngine(cand){
    if(!cand||!syn)return null;
    var want=cand.voiceURI||'',list=[];
    try{list=syn.getVoices();}catch(e){return null;}
    var i,best=null;
    for(i=0;i<list.length;i++){
      if(want&&list[i].voiceURI===want)return list[i];
    }
     
    for(i=0;i<list.length;i++){
      if(cand.lang&&list[i].lang===cand.lang){best=best||list[i];}
    }
    return best;
  }
   
  var LOAD_MIN_MS=650, LOAD_MAX_MS=12000, loadShowAt=0, loadTimer=null, loadMaxTimer=null;
  function setTtsLoading(on){
    var volGrp=(typeof tpVol!=='undefined'&&tpVol)?tpVol.closest('.tp-vol'):null;
    function setCls(v){
      if(fab)fab.classList.toggle('is-loading',v);
      if(volGrp)volGrp.classList.toggle('is-loading',v);
    }
    function clearAll(){
      if(loadTimer){clearTimeout(loadTimer);loadTimer=null;}
      if(loadMaxTimer){clearTimeout(loadMaxTimer);loadMaxTimer=null;}
      loadShowAt=0;
      setCls(false);
    }
    if(on){
      if(loadTimer){clearTimeout(loadTimer);loadTimer=null;}
      loadShowAt=Date.now();
      setCls(true);
       
      if(loadMaxTimer){clearTimeout(loadMaxTimer);}
      loadMaxTimer=setTimeout(function(){loadMaxTimer=null;loadShowAt=0;setCls(false);},LOAD_MAX_MS);
    }else{
      if(loadShowAt){
        var remain=LOAD_MIN_MS-(Date.now()-loadShowAt);
        if(remain>0){
          if(!loadTimer){
            loadTimer=setTimeout(function(){loadTimer=null;clearAll();},remain);
          }
          return;
        }
      }
      clearAll();
    }
  }
   
  var warmDone=false;
  function warmSyn(){
    if(!syn||warmDone)return;warmDone=true;
    try{syn.getVoices();}catch(e){}
    try{syn.resume();}catch(e){}
  }
  function refreshVoices(){
    try{voices=syn.getVoices();}catch(e){voices=[];}
    if(voices.length)voicesChangedFired=true;
    zhVoices=[];var i;
    for(i=0;i<voices.length;i++){
      var cand=voices[i];
      if(!/^zh([-_]|$)/i.test(cand.lang||''))continue;    
      zhVoices.push(cand);                                 
    }
    keepVoiceTip();     
    zhVoices.sort(function(a,b){return voiceOrder(a)-voiceOrder(b);});
    if(voiceSel){
      var prevSel=voiceSel.value||'',opts=[];
      if(!zhVoices.length)opts.push('<option value="">系统默认</option>');
      for(i=0;i<zhVoices.length;i++){
        var m=voiceMeta(zhVoices[i]);
        var label=m.g?(m.cn+'（'+m.g+'）'):m.cn;
        opts.push('<option value="'+escHtml(zhVoices[i].voiceURI)+'">'+escHtml(label)+'</option>');
      }
       
      voiceSel.innerHTML=opts.join('');
       
      var ok=false,saved=null;
      try{saved=localStorage.getItem(TVKEY);}catch(e){}
      if(saved){
        try{voiceSel.value=saved;ok=(voiceSel.value===saved);}catch(e){ok=false;}
      }
      if(!ok&&prevSel){
        try{voiceSel.value=prevSel;ok=(prevSel&&voiceSel.value===prevSel);}catch(e){ok=false;}
      }
      if(!ok){var dv=defaultVoice();if(dv){try{voiceSel.value=dv.voiceURI;}catch(e){}}}
    }
     
    if(warnEl){
      var showWarn=false,msg='';
      if(voicesChangedFired){
        if(!voices.length){
           
          showWarn=false;
        }else if(!zhVoices.length){
          showWarn=true;
          msg='未检测到中文语音：请在系统设置中安装中文语音包后完全退出并重开浏览器。Windows：设置→时间和语言→语言和区域→中文→语言选项→语音→添加语音；macOS：辅助功能→朗读内容→系统声音→管理声音。';
        }
      }
      warnEl.hidden=!showWarn;
      if(showWarn)warnEl.textContent=msg;
    }
    applyVoice(false);
     
     
    setTtsLoading(!voicesChangedFired);
  }
  if(typeof syn.addEventListener==='function'){try{syn.addEventListener('voiceschanged',refreshVoices);}catch(e){}}
  refreshVoices();
   
  setTimeout(function(){if(!voicesChangedFired&&syn){voicesChangedFired=true;refreshVoices();}},3000);
   
  var SENT_RE=/[^。！？；!?；\n]+[。！？；!?；\n]*/g;
  function blockOf(node){
    var el=node.parentElement;
    while(el&&el!==document.body){
      var tag=(el.tagName||'').toLowerCase();
      if(/^(p|li|h1|h2|h3|h4|h5|td|blockquote|pre|div)$/.test(tag))return el;
      el=el.parentElement;
    }
    return node.parentElement;
  }
   
  var PRON_DICT={
     
    "重邮":"崇邮",
     
    "重庆":"崇庆","厦门":"下门","蚌埠":"蹦埠","六安":"路安",
    "亳州":"博州","滁州":"除州","番禺":"潘禺","秘鲁":"必鲁",
    "柏林":"勃林","华山":"话山","乐山":"月山","乐清":"月清",
    "单县":"善县","龟兹":"秋兹"
  };
   
  var DIGIT_READ={'0':'零','1':'幺','2':'二','3':'三','4':'四','5':'五','6':'六','7':'七','8':'八','9':'九'};
  var NUM_SPECIAL=['2011','101','111','863','973','985','211'];  
  function readNumDigits(s){
    var o='';
    for(var i=0;i<s.length;i++)o+=DIGIT_READ[s.charAt(i)]||s.charAt(i);
    return o;
  }
  function applyPronDict(t){
    if(!t||typeof t!=='string'||t.length<2)return t;
    var ks=Object.keys(PRON_DICT).sort(function(a,b){return b.length-a.length;});
    for(var i=0;i<ks.length;i++){
      var k=ks[i];
      if(t.indexOf(k)>=0)t=t.split(k).join(PRON_DICT[k]);
    }
    return t;
  }
  function fixReadText(t){
    if(!t||typeof t!=='string')return t;
    t=applyPronDict(t);
     
    for(var i=0;i<NUM_SPECIAL.length;i++){
      var n=NUM_SPECIAL[i];
      t=t.replace(new RegExp('(^|[^0-9])'+n+'(?![0-9])','g'),'$1'+readNumDigits(n));
    }
    return t.replace(/(^|[^A-Za-z0-9+\-])C\+(?!\+|[A-Za-z0-9\-])/g,'$1C加')
            .replace(/(^|[^A-Za-z0-9+\-])C\-(?!\-|[A-Za-z0-9+])/g,'$1C减');
  }
   
  function skipInfoOf(item){
    if(!item||!item.blockEl||!item.blockEl.closest)return null;
    if(skipTableChk&&skipTableChk.checked){
      var tbl=item.blockEl.closest('table');
      if(isLongTable(tbl))return {type:'table',root:tbl};
    }
    if(skipGlossChk&&skipGlossChk.checked){
      var g=item.blockEl.closest('.fn-defs');
      if(g)return {type:'gloss',root:g};
    }
    return null;
  }
   
  function buildQueue(sentences,fromIdx){
    var q=[],_annT=[],_annG=[],i;
    for(i=fromIdx;i<sentences.length;i++){
      var _S=sentences[i],_sk=skipInfoOf(_S);
      if(_sk){
        var _arr=(_sk.type==='table')?_annT:_annG;
        if(_arr.indexOf(_sk.root)<0){
          _arr.push(_sk.root);
          q.push({sentIdx:i,isSkip:true,
            text:(_sk.type==='table'?'下面是一个长表格，将为您跳过。':'下面是本文标注词条，将为您跳过。')});
        }
        continue;
      }
      q.push({sentIdx:i,text:_S.text});
    }
    return q;
  }
  function buildSentences(anchor){
    var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+anchor+'"]');}catch(e){}
    if(!slot)return [];
    var art=slot.querySelector('article.note')||slot,out=[],walker,n;
     
     
    try{walker=document.createTreeWalker(art,NodeFilter.SHOW_TEXT,null);}catch(e){return [];}
    var groups=[],cur=null,i,k;
    while((n=walker.nextNode())){
      var _pe=n.parentElement;
      if(_pe&&_pe.closest&&_pe.closest('sup.fn-ref'))continue;
       
      if(_pe&&_pe.closest&&_pe.closest('.note-end'))continue;
      var txt=n.nodeValue||'';if(!txt.trim())continue;
      var blk=blockOf(n);
      if(!cur||cur.blk!==blk){cur={blk:blk,text:'',frags:[]};groups.push(cur);}
      var off=cur.text.length;
      cur.frags.push({node:n,b0:off,b1:off+txt.length});
      cur.text+=txt;
    }
    for(i=0;i<groups.length;i++){
      var G=groups[i],m;
      SENT_RE.lastIndex=0;
      while((m=SENT_RE.exec(G.text))){
        var s=m[0];if(!s.trim())continue;
        var start=m.index,end=m.index+s.length;
         
        var fs=[];
        for(k=0;k<G.frags.length;k++){
          var f=G.frags[k];
          if(f.b1<=start)continue;
          if(f.b0>=end)break;
          var a=Math.max(start,f.b0),b=Math.min(end,f.b1);
          if(b>a)fs.push({node:f.node,from:a-f.b0,to:b-f.b0,so:a-start,s1:b-start});
        }
        if(s.length>300){
          var off2=0;
          while(s.length-off2>180){
            out.push({text:fixReadText(s.slice(off2,off2+180)),blockEl:G.blk,frags:clipFrags(fs,off2,off2+180)});
            off2+=180;
          }
          out.push({text:fixReadText(s.slice(off2)),blockEl:G.blk,frags:clipFrags(fs,off2,s.length)});
        }else{
          out.push({text:fixReadText(s),blockEl:G.blk,frags:fs});
        }
      }
    }
    return out;
  }
   
  function clipFrags(fs,c,d){
    var r=[],k;
    for(k=0;k<fs.length;k++){
      var f=fs[k];
      if(f.s1<=c)continue;
      if(f.so>=d)break;
      var x=Math.max(c,f.so),y=Math.min(d,f.s1);
      if(y>x)r.push({node:f.node,from:f.from+(x-f.so),to:f.from+(y-f.so)});
    }
    return r;
  }
   
  function clearHL(){
    if(hlRanges){var k;for(k=0;k<hlRanges.length;k++){try{hlRanges[k].detach();}catch(e){}}hlRanges=null;}
    if(hlBlock){hlBlock.classList.remove('tts-cur-block');hlBlock=null;}
    if(HL){try{HL.delete('tts-cur');}catch(e){}}
  }
  function isOffscreen(el){
    var r=el.getBoundingClientRect(),vh=window.innerHeight||document.documentElement.clientHeight;
    return r.top<vh*0.12||r.bottom>vh*0.9;
  }
  function scrollToEl(el){
    try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){try{el.scrollIntoView();}catch(e2){}}
  }
  function markSentence(item){
    clearHL();
    if(!item)return;
    var el=item.blockEl;
    if(HL&&item.frags&&item.frags.length){
      try{
        var ranges=[],k;
        for(k=0;k<item.frags.length;k++){
          var f=item.frags[k],r=document.createRange();
          r.setStart(f.node,f.from);
          r.setEnd(f.node,f.to);
          ranges.push(r);
        }
         
        var h=new Highlight(ranges[0]);
        for(k=1;k<ranges.length;k++){h.add(ranges[k]);}
        HL.set('tts-cur',h);hlRanges=ranges;
        if(el&&isOffscreen(el))scrollToEl(el);
        return;
      }catch(e){}
    }
    if(el){el.classList.add('tts-cur-block');hlBlock=el;if(isOffscreen(el))scrollToEl(el);}
  }
   
  function cursorSentIdx(anchor){
     
    if(lastSentAnchor&&lastSentIdx>=0)return lastSentIdx;
    try{
       
      var node=null,off=0;
      if(lastCaretNode){node=lastCaretNode;off=lastCaretOff;}
      else{
        var sel=window.getSelection();
        if(!sel||!sel.anchorNode)return -1;
        node=sel.anchorNode;off=sel.anchorOffset;
      }
      var slot=document.querySelector('.note-slot[data-anchor="'+anchor+'"]');
      if(!slot)return -1;
      var art=slot.querySelector('article.note')||slot;
      if(!art.contains(node))return -1;
      if(node.nodeType===1){
        var w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT,null),f=w.nextNode();
        if(!f)return -1;node=f;off=0;
      }
      var i,k;
      for(i=0;i<sentences.length;i++){
        var fr=sentences[i].frags||[];
        for(k=0;k<fr.length;k++){
          if(fr[k].node===node&&off<=fr[k].to)return i;
        }
      }
      for(i=0;i<sentences.length;i++){
        var fr2=sentences[i].frags||[];
        for(k=0;k<fr2.length;k++){if(fr2[k].node===node)return i;}
      }
    }catch(e){}
    return -1;
  }
   
  window.__gkCaretRec=function(){return {anchor:lastSentAnchor,idx:lastSentIdx,text:lastSentText,hasNode:!!lastCaretNode};};
   
  window.__gkSentSnapshot=function(a){return buildSentences(a||currentNote().anchor).map(function(s){return s.text;});};
   
  window.__gkQueueSnapshot=function(a,fromIdx){
    var ss=buildSentences(a||currentNote().anchor);
    return buildQueue(ss,typeof fromIdx==='number'?fromIdx:0).map(function(q){return q.text;});
  };
   
  window.__gkLocateSent=function(text,fallback){return locateSent(text,fallback);};
   
  var caretEl=null;
   
  var lastCaretNode=null,lastCaretOff=0;
   
  var lastSentAnchor='',lastSentIdx=-1,lastSentText='';
  function caretRangeAt(x,y){
    try{
      if(document.caretRangeFromPoint)return document.caretRangeFromPoint(x,y);
      if(document.caretPositionFromPoint){
        var cp=document.caretPositionFromPoint(x,y);
        if(cp){var r=document.createRange();r.setStart(cp.offsetNode,cp.offset);r.collapse(true);return r;}
      }
    }catch(e){}
    return null;
  }
  function showCaret(x,y){
     
    try{
      var _t=document.elementFromPoint(x,y);
      if(_t&&_t.closest&&(_t.closest('button')||_t.closest('.gk-tts-title-btn')))return hideCaret(true);
    }catch(e){}
    var r=caretRangeAt(x,y);
    if(!r||!r.startContainer)return hideCaret(true);
    var n=r.startContainer;
    var el=n.nodeType===1?n:n.parentElement;
    var art=el&&el.closest?el.closest('article.note'):null;
    if(!art)return hideCaret(true);
    var rect=r.getBoundingClientRect();
    if(!caretEl){caretEl=document.createElement('div');caretEl.className='tts-caret';document.body.appendChild(caretEl);}
    var h=rect.height||16;
    caretEl.style.left=(rect.left-1)+'px';
    caretEl.style.top=(rect.top)+'px';
    caretEl.style.height=h+'px';
    caretEl.classList.add('on');
     
    lastCaretNode=r.startContainer;lastCaretOff=r.startOffset;
     
    var _slot=art.closest?art.closest('.note-slot'):null;
    var _anchor=_slot?_slot.getAttribute('data-anchor'):'';
    if(_anchor){
      lastSentAnchor=_anchor;
      lastSentIdx=sentIndexOfNode(n,r.startOffset,_anchor);
      var _ss=[];
      try{_ss=buildSentences(_anchor);}catch(e){_ss=[];}
      lastSentText=(lastSentIdx>=0&&lastSentIdx<_ss.length)?(_ss[lastSentIdx].text||''):'';
    }else{lastSentAnchor='';lastSentIdx=-1;lastSentText='';}
    // v3.0.0 新增：光标上方显示「从当前句子朗读」按钮（3 秒后自动消失）
    // 2026-12-01 用户定：仅当浏览器支持朗读且当前篇支持朗读（__gkTtsGate）才显示
    var _gate=(window.__gkTtsGate)?window.__gkTtsGate():null;
    if(lastSentAnchor && lastSentIdx>=0 && _gate && _gate.ok){
      if(!window.__gkCaretReadBtn){
        var rb=document.createElement('button');
        rb.type='button'; rb.className='tts-caret-read'; rb.id='gkCaretReadBtn';
        rb.innerHTML='<svg class="tts-caret-read-ic" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3z"></path><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.06c1.48-.74 2.5-2.26 2.5-4.03z"></path></svg>从当前句子朗读';
        document.body.appendChild(rb); window.__gkCaretReadBtn=rb;
      }
      var cb=window.__gkCaretReadBtn;
      cb.classList.add('on');
      var bh=(cb.offsetHeight||28);
      var top=(rect.top<bh+10)?(rect.bottom+6):(rect.top-bh-6);
      cb.style.left=Math.max(4,(rect.left-4))+'px';
      cb.style.top=Math.max(4,top)+'px';
      if(window.__gkCaretReadTimer)clearTimeout(window.__gkCaretReadTimer);
      window.__gkCaretReadTimer=setTimeout(function(){ if(cb)cb.classList.remove('on'); },3000);
    }else if(window.__gkCaretReadBtn){window.__gkCaretReadBtn.classList.remove('on');}
  }
   
  function hideCaret(keepRecord){
    if(caretEl)caretEl.classList.remove('on');
    if(window.__gkCaretReadBtn)window.__gkCaretReadBtn.classList.remove('on');
    if(keepRecord)return;
    lastCaretNode=null;lastCaretOff=0;lastSentAnchor='';lastSentIdx=-1;lastSentText='';
  }
   
  function sentIndexOfNode(node,off,anchor){
    if(!anchor)return -1;
    var ss=[];
    try{ss=buildSentences(anchor);}catch(e){return -1;}
    var i,k;
    for(i=0;i<ss.length;i++){
      var fr=ss[i].frags||[];
      for(k=0;k<fr.length;k++){if(fr[k].node===node&&off<=fr[k].to)return i;}
    }
    for(i=0;i<ss.length;i++){
      var fr2=ss[i].frags||[];
      for(k=0;k<fr2.length;k++){if(fr2[k].node===node)return i;}
    }
    return -1;
  }
  document.addEventListener('click',function(e){if(e.isTrusted)showCaret(e.clientX,e.clientY);},false);
  window.addEventListener('scroll',function(){hideCaret(true);},{passive:true});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hideCaret();});
   
   
  function setStatus(s,isWarn){if(statusEl){statusEl.textContent=s;statusEl.classList.toggle('is-warn',!!isWarn);}}
  function currentNote(){
    var c=null;try{c=(window.__gkCurrent)?window.__gkCurrent():null;}catch(e){c=null;}
    return {anchor:(c&&c.anchor)?c.anchor:'',title:(c&&c.title)?c.title:(document.title||'')};
  }
  function setUI(){
    if(playBtn){
       
      if(speaking&&!paused){
        if(playTextEl)playTextEl.textContent='暂停';
        playBtn.classList.add('is-active');playBtn.classList.add('is-playing');
        playBtn.classList.remove('is-paused');
        playBtn.setAttribute('aria-label','暂停播放');
      }else if(paused){
        if(playTextEl)playTextEl.textContent='继续';
        playBtn.classList.add('is-active');playBtn.classList.remove('is-playing');
        playBtn.classList.add('is-paused');
        playBtn.setAttribute('aria-label','继续播放');
      }else{
        if(playTextEl)playTextEl.textContent='朗读';
        playBtn.classList.remove('is-active','is-playing','is-paused');
        playBtn.setAttribute('aria-label','朗读当前篇');
      }
    }
     
    if(playerEl){
      var showPlayer=(speaking||paused)||playerStay;
      var justShown=showPlayer&&!playerWasShown;
      playerWasShown=showPlayer;
      playerEl.classList.toggle('show',showPlayer);
      playerEl.classList.toggle('is-playing',speaking&&!paused);
      playerEl.setAttribute('aria-hidden',showPlayer?'false':'true');
       
      if(justShown&&panel){panel.classList.remove('open');if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
    }
    if(tpPlay){
      tpPlay.classList.toggle('is-playing',speaking&&!paused);
      var _playTip=(speaking&&!paused)?'暂停播放':(paused?'继续播放':'朗读当前篇');
      tpPlay.setAttribute('aria-label',_playTip);
      setTip(tpPlay,_playTip);
    }
     
    if(tpStop)tpStop.disabled=!(speaking||playerStay);
    if(tpPrev)tpPrev.disabled=!speaking;
    if(tpNext)tpNext.disabled=!speaking;
     
    if(tpSentPrev)tpSentPrev.disabled=!(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx>0);
    if(tpSentNext)tpSentNext.disabled=!(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx<sentences.length-1);
     
    var _pnPrev=document.getElementById('pnPrev'),_pnNext=document.getElementById('pnNext');
    setTip(tpPrev,(_pnPrev&&_pnPrev.disabled)?'播放上一篇（已经是第一篇）':'播放上一篇');
    setTip(tpNext,(_pnNext&&_pnNext.disabled)?'播放下一篇（已经是最后一篇）':'播放下一篇');
    setTip(tpSentPrev,(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx<=0)?'播放上一句（已经是第一句）':'播放上一句');
    setTip(tpSentNext,(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx>=sentences.length-1)?'播放下一句（已经是最后一句）':'播放下一句');
    if(tpProgress)updateProgress();
    if(stopBtn)stopBtn.disabled=!(speaking||playerStay);
    if(fab)fab.classList.toggle('is-active',speaking);
     
    var c=currentNote();
    var btns=document.querySelectorAll('.gk-tts-title-btn');
    for(var i=0;i<btns.length;i++){
      var on=speaking&&btns[i].getAttribute('data-anchor')===c.anchor;
      btns[i].classList.toggle('is-active',on);
      btns[i].setAttribute('aria-label',on?'停止朗读':'语音朗读');
    }
  }
   
   
  function updateProgress(){
    if(progDragging)return;
    var n=0,m=(sentences&&sentences.length>0)?sentences.length:1;
    if(queue&&queue.length>0&&queue[curIdx]){n=queue[curIdx].sentIdx;if(n<0)n=0;}
    if(n>=m)n=m-1;
    if(tpProgress){
      tpProgress.max=String(Math.max(0,m-1));
      tpProgress.value=String(n);
      var pct=(m>1)?(n/(m-1)):0;
      tpProgress.style.background='linear-gradient(to right,#7FD9A8 0%,#7FD9A8 '+(pct*100)+'%,rgba(255,255,255,.28) '+(pct*100)+'%,rgba(255,255,255,.28) 100%)';
    }
    if(tpProgBubble)tpProgBubble.textContent='第 '+(n+1)+' / '+m+' 句';
  }
   
  function playAdjacent(dir){
    var b=dir<0?document.getElementById('pnPrev'):document.getElementById('pnNext');
    if(!b||b.disabled)return;
    var before=currentNote().anchor;
    setStatus(dir<0?'播放上一篇…':'播放下一篇…');
    try{b.click();}catch(e){return;}
    var tries=0;
    var timer=setInterval(function(){
      tries++;
      if(tries>50){clearInterval(timer);setStatus('切换失败，请重试');return;}
      var c=currentNote(),a=c.anchor;
      if(!a||a===before)return;
      var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+a+'"]');}catch(e){}
      var ready=!(slot&&slot.getAttribute('data-src')&&!slot.getAttribute('data-ready'));
      if(ready){clearInterval(timer);stop();setTimeout(function(){speak(0);},120);}
    },250);
  }
   
  function enqueueFrom(idx){
    var my=batchId,v=chosenVoice;
     
    if(syn.paused){try{syn.resume();}catch(e){}}
    function speakOne(qi){
      if(my!==batchId)return;
      if(qi>=queue.length){finish('朗读完成',true);return;}
      var item=queue[qi];
       
      try{window.__gkReadLog=(window.__gkReadLog||[]);window.__gkReadLog.push(item.text);}catch(e){}
      var u=new SpeechSynthesisUtterance(item.text);
       
      var realVoice=null,voName='';
      if(v){
         
        realVoice=voiceInEngine(v);
        voName=realVoice?(realVoice.name||v.name||''):'';
      }
      u.lang='zh-CN';if(realVoice)u.voice=realVoice;
      u.rate=rate;u.pitch=chosenPitch;u.volume=chosenVol;
      curVoiceName=voName||'(系统默认)';
       
      if(qi===0){
        if(firstStartTimer){clearTimeout(firstStartTimer);}
        firstStartTimer=setTimeout(function(){
          if(my!==batchId)return;
          if(curIdx===0&&!firstStarted&&speaking){
            try{syn.pause();}catch(e){}
            try{syn.resume();}catch(e){}
            setStatus('语音引擎响应慢，正在唤醒…');
          }
        },3500);
      }
      u.onstart=function(){
        if(my!==batchId)return;
        anyStarted=true;   
        if(qi===0){firstStarted=true;}
        if(firstStartTimer){clearTimeout(firstStartTimer);firstStartTimer=null;}
        setTtsLoading(false);   
        if(warnEl){warnEl.hidden=true;}   
        curIdx=qi;
        markSentence(sentences[item.sentIdx]);
         
        var _dIdx=(queue[qi]&&typeof queue[qi].sentIdx==='number')?queue[qi].sentIdx:qi;
        setStatus('正在朗读：第 '+(_dIdx+1)+' / '+sentences.length+' 句');
        if(tpProgress)updateProgress();
      };
      u.onend=function(){
        if(my!==batchId)return;
        if(qi>=queue.length-1){finish('朗读完成',true);}
        else{speakOne(qi+1);}
      };
      u.onerror=function(ev){
        if(my!==batchId)return;
        var code=(ev&&ev.error)?ev.error:'unknown';
         
        errStreak++;lastErr=code;
         
        if(errStreak>=3){finish('朗读失败：语音引擎返回 '+code,false,true);return;}
        if(qi>=queue.length-1){finish('朗读失败：语音引擎返回 '+code,false,true);}
        else{speakOne(qi+1);}
      };
      try{syn.speak(u);}catch(e){
        if(qi>=queue.length-1){finish('朗读失败',false);}
        else{speakOne(qi+1);}
      }
    }
    speakOne(idx);
  }
  function restartFromCur(){
    if(!speaking)return;
    var keep=curIdx;
    batchId++;try{syn.cancel();}catch(e){}
    enqueueFrom(keep);
  }
  function speak(fromSentIdx,forceAnchor,fromText){
     
    var c=currentNote();
    var anchor=forceAnchor||c.anchor;
     
    try{window.__gkSpeakCount=(window.__gkSpeakCount||0)+1;window.__gkSpeakSeq=(window.__gkSpeakSeq||[]);window.__gkSpeakSeq.push({n:window.__gkSpeakCount,anchor:anchor,idx:fromSentIdx});}catch(e){}
    if(!anchor){setStatus('当前篇不支持朗读，请先打开一篇笔记',true);return;}
    var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+anchor+'"]');}catch(e){}
    if(slot&&slot.getAttribute('data-src')&&!slot.getAttribute('data-ready')){
      setStatus('内容加载中…');
      try{if(window.__gkJumpTo)window.__gkJumpTo(anchor);}catch(e){}
      return;
    }
    sentences=buildSentences(anchor);
    if(!sentences.length){setStatus('当前篇不支持朗读，请先打开一篇笔记',true);return;}
    var si=(typeof fromSentIdx==='number'&&fromSentIdx>=0&&fromSentIdx<sentences.length)?fromSentIdx:0;
     
    if(fromText){
      var _fi=-1;
      for(var _j=0;_j<sentences.length;_j++){if(sentences[_j].text===fromText){_fi=_j;break;}}
      if(_fi>=0)si=_fi;
    }
     
    try{window.__gkSpeakDiag={anchor:anchor,cAnchor:c.anchor,fromIdx:fromSentIdx,
      fromText:(fromText||'').slice(0,20),fi:si,si:si,len:sentences.length,
      first:(sentences[si]&&sentences[si].text||'').slice(0,20),
      s18:(sentences[18]&&sentences[18].text||'').slice(0,20),
      s31:(sentences[31]&&sentences[31].text||'').slice(0,20)};}catch(e){}
    queue=buildQueue(sentences,si);
    queueTotal=queue.length;curIdx=0;
    batchId++;try{syn.cancel();}catch(e){}
    finished=false;speaking=true;paused=false;errStreak=0;lastErr='';anyStarted=false;
    firstStarted=false;if(firstStartTimer){clearTimeout(firstStartTimer);firstStartTimer=null;}
    setStatus('正在朗读：'+(c.title||c.anchor));setUI();
    hideCaret();
     
    setTtsLoading(true);
    enqueueFrom(0);
  }
  function finish(msg,doNext,isFail,byStop){
    if(finished)return;
     
    if(!anyStarted&&doNext&&!isFail){
      msg='没有检测到声音：请检查浏览器/系统是否静音，或更换朗读音色';
      isFail=true;
    }
     
    if(byStop){playerStay=false;}else{playerStay=true;}
    setTtsLoading(false);   
    finished=true;speaking=false;paused=false;clearHL();
     
     
    if(doNext&&loopChk&&loopChk.checked&&anyStarted){
       
      var _loopTitle=currentNote().title||currentNote().anchor||'当前篇';
      setStatus('本篇读完，将继续循环播放当前篇…');
      var _lb=batchId;
      announceThen('本篇已经播放完，将继续循环播放当前篇：'+_loopTitle,function(){
        if(batchId!==_lb)return;
        speak(0);
      });
      return;
    }
    if(doNext&&nextChk&&nextChk.checked&&anyStarted){
      var nb=document.getElementById('pnNext');
      if(nb&&!nb.disabled){
         
        var _fromA=currentNote().anchor;
         
        setStatus('本篇读完，自动跳下一篇…');
        try{nb.click();}catch(e){}
        var _nextTitle=currentNote().title||currentNote().anchor||'下一篇';
        var _cb=batchId;
        announceThen('本篇已经播放完，将为您播放下一篇：'+_nextTitle,function(){
          if(batchId!==_cb)return;
          waitNextAndSpeak(_fromA);
        });
        return;
      }
    }
    queue=[];sentences=[];queueTotal=0;curIdx=0;
    setStatus(msg,!!isFail);setUI();
     
    if(isFail){
      try{if(window.__gkShowToast)window.__gkShowToast(msg);}catch(e){}
    }
  }
  function waitNextAndSpeak(fromA){
     
    var tries=0;
    var timer=setInterval(function(){
      tries++;
      if(tries>60){clearInterval(timer);finish('朗读完成',false);return;}
      var c=currentNote();
      if(c.anchor===fromA)return;
      var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+c.anchor+'"]');}catch(e){}
      if(!slot)return;
      var ready=!(slot.getAttribute('data-src')&&!slot.getAttribute('data-ready'));
      if(ready){clearInterval(timer);setTimeout(function(){speak(0);},200);}
    },300);
  }
   
  function announceThen(text,next){
    var done=false,_to=null;
    function fire(){if(done)return;done=true;try{clearTimeout(_to);}catch(e){}if(next)next();}
    try{
      var u=new SpeechSynthesisUtterance(fixReadText(text));
      u.lang='zh-CN';
      var rv=null;try{if(chosenVoice)rv=voiceInEngine(chosenVoice);}catch(e){}
      if(rv)u.voice=rv;
      u.rate=rate;u.pitch=chosenPitch;u.volume=chosenVol;
      u.onend=fire;u.onerror=fire;
      try{syn.speak(u);}catch(e){fire();return;}
      _to=setTimeout(fire,Math.max(4500,text.length*280));
    }catch(e){fire();}
  }
  function stop(){
    batchId++;try{syn.cancel();}catch(e){}
     
    playerStay=false;
    if(!finished){finish('已停止',false,false,true);}
    else{setUI();updateProgress();}
  }
  function togglePlay(){
    if(speaking){
      if(paused){try{syn.resume();}catch(e){}paused=false;setStatus('继续播放');setUI();}
      else{try{syn.pause();}catch(e){}paused=true;setStatus('已暂停，点击「继续」恢复');setUI();}
    }else{speak(0);}
  }
   
  function playNote(a){
    if(!a)return;
    var c=currentNote();
    if(speaking&&c.anchor===a){stop();return;}
    if(c.anchor===a){speak(0);return;}
    try{if(window.__gkJumpTo)window.__gkJumpTo(a);}catch(e){}
    setStatus('正在打开该篇…');
    var tries=0;
    var timer=setInterval(function(){
      tries++;
      if(tries>50){clearInterval(timer);setStatus('打开失败，请重试');return;}
      var now=currentNote();
      if(now.anchor===a){
        var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+a+'"]');}catch(e){}
        var ready=!(slot&&slot.getAttribute('data-src')&&!slot.getAttribute('data-ready'));
        if(ready){clearInterval(timer);setTimeout(function(){speak(0);},150);}
      }
    },250);
  }
   
  function locateSent(text,fallback){
    var ss=[];
    try{ss=buildSentences(currentNote().anchor);}catch(e){ss=[];}
    if(!ss.length)return -1;
    var i;
    if(text){
       
      for(i=0;i<ss.length;i++){if(ss[i].text===text)return i;}
      return -1;
    }
    return (fallback>=0&&fallback<ss.length)?fallback:0;
  }
  function playAt(a,si,text){
    if(!a)return;
    if(si<0)si=0;
    var c=currentNote();
    var needJump=c.anchor!==a;
    if(needJump){
      try{if(window.__gkJumpTo)window.__gkJumpTo(a);}catch(e){}
      setStatus('正在打开该篇…');
    }
     
    var tries=0,lastSnap=null;
    var timer=setInterval(function(){
      tries++;
      if(tries>80){clearInterval(timer);setStatus('打开失败，请重试');return;}
      var now=currentNote();
      if(now.anchor!==a)return;
      var slot=null;try{slot=document.querySelector('.note-slot[data-anchor="'+a+'"]');}catch(e){}
      var ready=!(slot&&slot.getAttribute('data-src')&&!slot.getAttribute('data-ready'));
      if(!ready)return;
      var ss=[];
      try{ss=buildSentences(a);}catch(e){ss=[];}
      if(!ss.length)return;
      if(text){
        var fi=-1;
        for(var j=0;j<ss.length;j++){if(ss[j].text===text){fi=j;break;}}
        if(fi<0){lastSnap=null;return;}    
        if(lastSnap){
          var same=lastSnap.length===ss.length;
          if(same){for(var k=0;k<ss.length;k++){if(lastSnap[k]!==ss[k].text){same=false;break;}}}
          if(same){
             
            try{window.__gkPlayDiag={anchor:a,si:si,idx:fi,text:text,
              sent:ss[fi].text||'',len:ss.length};}catch(e){}
            clearInterval(timer);setTimeout(function(){speak(fi,a,text);},150);
            return;
          }
        }
        lastSnap=ss.map(function(s){return s.text;});
      }else{
        var idx=(si>=0&&si<ss.length)?si:0;
        clearInterval(timer);setTimeout(function(){speak(idx,a);},150);
      }
    },250);
  }
  function applyRate(){
    rate=parseFloat(rateSel.value)||1;
     
    try{localStorage.setItem(TRATEKEY,rateSel.value);}catch(e){}
    if(speaking&&!paused)restartFromCur();
  }
  function applyVoice(restart){
    var val=voiceSel?voiceSel.value:'';
    chosenVoice=pickVoice();
     
    chosenPitch=1;
    if(restart!==false&&speaking&&!paused)restartFromCur();
  }
   
  function openPanel(){warmSyn();panel.classList.add('open');if(fab)fab.setAttribute('aria-expanded','true');setUI();if(window.__gkPanelsExclusive){window.__gkPanelsExclusive('ttsPanel');}if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
   
  function releaseTtsForce(){
    if(tpTtsBase===null)return;
    tpTtsBase=null;
    if(document.body)document.body.classList.remove('gk-tts-force');
    if(tpTtsBtn){tpTtsBtn.setAttribute('aria-expanded','false');setTip(tpTtsBtn,'打开设置面板');}
  }
  function closePanel(){releaseTtsForce();panel.classList.remove('open');if(fab)fab.setAttribute('aria-expanded','false');if(window.__gkSyncFabLock){window.__gkSyncFabLock();}}
  window.__gkTtsClose=closePanel;
  function togglePanel(){if(panel.classList.contains('open'))closePanel();else openPanel();}
   
  var tipTimer=null;
  function hideTtsTip(){if(!tip)return;tip.classList.remove('show');if(tipTimer){clearTimeout(tipTimer);tipTimer=null;}}
  function showTtsTip(ms){if(!tip)return;hideTtsTip();tip.classList.add('show');if(ms){tipTimer=setTimeout(function(){tip.classList.remove('show');tipTimer=null;},ms);}}
  // 2026-12-01 用户定：当前篇章不支持朗读（无对应 .note-slot，如封面/编撰说明/目录
  // 等固定栏目）时，点右侧浮动朗读按钮不弹播放面板，只用原有气泡提示；支持朗读的
  // 篇章才弹面板。修复面板打开后状态栏出现「当前篇不支持朗读」的遗留问题。
  // 判断用三级兜底（滚动监听的 CUR.anchor 有节流/时序延迟，单靠它会在正文页误判）：
  // ① __gkCurrent 的锚点查 slot；② location.hash 的元素向上找 slot；③ 视口内存在
  // 任何 .note-slot（用户正看着某篇正文）即视为支持。三级全落空（真的在固定栏目）才提示。
  function curNoteSupported(){
    var tries=[];
    try{var c=(window.__gkCurrent)?window.__gkCurrent():null;if(c&&c.anchor)tries.push(c.anchor);}catch(e){}
    try{var h=(location.hash||'').replace(/^#/,'');if(h)tries.push(h);}catch(e){}
    for(var i=0;i<tries.length;i++){
      var a=tries[i];
      try{if(a&&document.querySelector('.note-slot[data-anchor="'+a+'"]'))return true;}catch(e){}
      try{var el=a?document.getElementById(a):null;
        if(el&&el.closest&&el.closest('.note-slot'))return true;}catch(e){}
    }
    try{
      var sl=document.querySelectorAll('.note-slot');
      for(var j=0;j<sl.length;j++){
        var r=sl[j].getBoundingClientRect();
        if(r.top<window.innerHeight&&r.bottom>0)return true;
      }
    }catch(e){}
    return false;
  }
  // 2026-12-01 用户定：悬停时预检测并【刷新气泡内容】——浏览器不支持→「当前浏览器
  // 不支持语音朗读」；当前篇不支持→「当前篇不支持朗读」；都支持→默认「语音朗读」。
  // 悬停展示气泡、移出隐藏；触屏等无悬停路径在点击时补实时检测。
  function ttsBrowserSupported(){try{return !!(window.speechSynthesis&&window.SpeechSynthesisUtterance);}catch(e){return false;}}
  function refreshFabTip(){
    if(!tip)return;
    if(!ttsBrowserSupported()){tip.textContent='当前浏览器不支持语音朗读';}
    else if(fabSupport==='0'){tip.textContent='当前篇不支持朗读';}
    else{tip.textContent='语音朗读';}
  }
  var fabSupport=null;   // '1'=支持朗读 / '0'=不支持 / null=未检测
  function refreshFabSupport(){
    try{fabSupport=curNoteSupported()?'1':'0';}catch(e){fabSupport=null;}
  }
  fab.addEventListener('mouseenter',function(){refreshFabSupport();refreshFabTip();showTtsTip();});
  fab.addEventListener('focus',function(){refreshFabSupport();refreshFabTip();showTtsTip();});
  fab.addEventListener('mouseleave',hideTtsTip);
  fab.addEventListener('blur',hideTtsTip);
  // 光标「从当前句子朗读」按钮的显示门槛（骨架 showCaret 调用）：浏览器与当前篇都支持才允许显示
  window.__gkTtsGate=function(){
    var b=ttsBrowserSupported(),n=false;
    try{n=curNoteSupported();}catch(e){}
    return {browser:b,note:n,ok:!!(b&&n)};
  };
  fab.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    var wasOpen=panel.classList.contains('open');
    if(!wasOpen){
      // 悬停缓存可能过期（鼠标停在按钮上未移出、期间切换了篇章，mouseenter 不会再触发），
      // 故点击时实时重检；浏览器不支持走友情提示框，当前篇不支持走气泡。
      refreshFabSupport();
      if(!ttsBrowserSupported()){showTtsWarn();return;}
      if(fabSupport==='0'){
        refreshFabTip();
        showTtsTip(2600);
        return;
      }
    }
    togglePanel();
    if(wasOpen){showTtsTip(2200);}else{hideTtsTip();}
  });
  if(close)close.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();closePanel();});
  if(playBtn)playBtn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();togglePlay();});
   
  if(tpPlay)tpPlay.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();togglePlay();});
  if(tpStop)tpStop.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();stop();});
  if(tpPrev)tpPrev.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();playAdjacent(-1);});
  if(tpNext)tpNext.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();playAdjacent(1);});
   
  if(tpSentPrev)tpSentPrev.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
     
    if(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx>0){
      speak(queue[curIdx].sentIdx-1);
    }
  });
  if(tpSentNext)tpSentNext.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    if(speaking&&queue.length&&queue[curIdx]&&queue[curIdx].sentIdx<sentences.length-1){
      speak(queue[curIdx].sentIdx+1);
    }
  });
   
  if(tpTtsBtn)tpTtsBtn.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    if(tpTtsBase===null){
      var fv=true;
      if(fab){var cs=getComputedStyle(fab);fv=(cs.display!=='none'&&cs.visibility!=='hidden');}
      tpTtsBase={panelOpen:panel.classList.contains('open'),fabVisible:fv};
      if(document.body)document.body.classList.add('gk-tts-force');
      openPanel();
      tpTtsBtn.setAttribute('aria-expanded','true');
      setTip(tpTtsBtn,'收起设置面板');
    }else{
      var base=tpTtsBase;
      tpTtsBase=null;
      if(document.body)document.body.classList.remove('gk-tts-force');
      tpTtsBtn.setAttribute('aria-expanded','false');
      setTip(tpTtsBtn,'打开设置面板');
      if(base&&base.panelOpen){openPanel();}else{closePanel();}
    }
  });
   
  var volWaveEls=null;
  function updateVolIcon(){
    if(!tpVol)return;
    var grp=tpVol.closest('.tp-vol');
    var v=parseFloat(tpVol.value)||0;
    var n=(v<=0)?0:Math.ceil(v/20); if(n<0)n=0; if(n>5)n=5;
    if(!volWaveEls){volWaveEls=[].slice.call(grp.querySelectorAll('.wv'));}
    for(var i=0;i<volWaveEls.length;i++){volWaveEls[i].classList.toggle('is-on',i<n);}
    grp.setAttribute('data-level',String(n));
    var muted=v<=0;
    grp.classList.toggle('is-muted',muted);
    setTip(grp,muted?'恢复音量':'静音播放');
  }
  if(tpVol){
     
    var volHover=false, volThumbHalf=8;    
     
    var volNarrowQ=(window.matchMedia)?window.matchMedia('(max-width: 600px)'):null;
    function isNarrowVol(){return !!(volNarrowQ&&volNarrowQ.matches);}
    function showVolBubble(keepOpen){
      var grp=tpVol.closest('.tp-vol');
      var bub=grp?grp.querySelector('.tp-vol-bubble'):null;
      if(!grp||!bub)return;
      var pct=parseFloat(tpVol.value)||0;
      bub.textContent=isNarrowVol()?('音量 '+pct+'%'):(pct+'%');
      if(isNarrowVol()){
         
        bub.style.left='auto';
        bub.style.top=(29+(1-pct/100)*112)+'px';
      }else{
        bub.style.top='';
        var track=Math.max(0,tpVol.offsetWidth-volThumbHalf*2);
        bub.style.left=(tpVol.offsetLeft+(pct/100)*track+volThumbHalf)+'px';
      }
      grp.classList.add('is-dragging');
      if(bub._hideT){clearTimeout(bub._hideT);bub._hideT=null;}
      if(!keepOpen){bub._hideT=setTimeout(function(){hideVolBubble();},1200);}
    }
    function hideVolBubble(){
      var grp=tpVol.closest('.tp-vol');
      if(!grp)return;
      var bub=grp.querySelector('.tp-vol-bubble');
      if(bub&&bub._hideT){clearTimeout(bub._hideT);bub._hideT=null;}
      grp.classList.remove('is-dragging');
    }
     
    var volLastApply=0;
    tpVol.addEventListener('input',function(){chosenVol=(parseFloat(tpVol.value)||0)/100;if(chosenVol<0)chosenVol=0;if(chosenVol>1)chosenVol=1;saveVol(parseFloat(tpVol.value));updateVolIcon();showVolBubble(false);if(speaking&&!paused&&Date.now()-volLastApply>=300){volLastApply=Date.now();restartFromCur();}});
    tpVol.addEventListener('change',function(){showVolBubble(false);if(speaking&&!paused){volLastApply=Date.now();restartFromCur();}});
     
    (function(){
      var grp=tpVol.closest('.tp-vol');
      var icon=grp?grp.querySelector('svg'):null;
      if(!icon)return;
      var cur0=parseFloat(tpVol.value)||0;
      var lastVol=(cur0>0)?cur0:100;
      var narrowQ=volNarrowQ;
      function isNarrow(){return isNarrowVol();}
      function syncIconLabel(){icon.setAttribute('aria-label',isNarrow()?'点击静音或恢复音量并展开竖向调节':'点击静音或恢复音量');}
      icon.setAttribute('role','button');icon.setAttribute('tabindex','0');
      syncIconLabel();
      function closeVolPop(){if(grp)grp.classList.remove('is-open');}
      function toggleMute(){
        var cur=parseFloat(tpVol.value)||0, next;
        if(cur>0){lastVol=cur;next=0;}else{next=(lastVol>0)?lastVol:100;}
        tpVol.value=String(next);chosenVol=next/100;
        saveVol(next);    
        updateVolIcon();showVolBubble(false);
        if(speaking&&!paused){volLastApply=Date.now();restartFromCur();}
        if(window.__gkShowToast){window.__gkShowToast(next<=0?'已静音':'已恢复音量 '+next+'%');}
      }
      function onIconActivate(e){
        e.preventDefault();e.stopPropagation();
        toggleMute();    
        if(isNarrow()){
          var open=!grp.classList.contains('is-open');
          grp.classList.toggle('is-open',open);
          if(!open){hideVolBubble();}
        }
      }
      icon.addEventListener('click',onIconActivate);
      icon.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '||e.key==='Spacebar'){onIconActivate(e);}});
       
      document.addEventListener('click',function(e){
        if(!grp||!grp.classList.contains('is-open'))return;
        if(e.target&&e.target.closest&&e.target.closest('.tp-vol'))return;
        closeVolPop();hideVolBubble();
      });
      if(narrowQ&&narrowQ.addEventListener){narrowQ.addEventListener('change',function(e){
        if(!e.matches){closeVolPop();hideVolBubble();}
        syncIconLabel();
      });}
    })();
     
    tpVol.addEventListener('mouseenter',function(){volHover=true;showVolBubble(true);});
    tpVol.addEventListener('mousemove',function(){volHover=true;showVolBubble(true);});
    tpVol.addEventListener('mouseleave',function(){volHover=false;hideVolBubble();});
    tpVol.addEventListener('blur',function(){volHover=false;hideVolBubble();});
    if(tpVol.closest('.tp-vol')){tpVol.closest('.tp-vol').addEventListener('mouseleave',function(){volHover=false;hideVolBubble();});}
  }
   
  var progDragging=false,progHover=false,progThumbHalf=7,progLastApply=0;
  if(tpProgress){
    var progWrap=document.getElementById('tpProgressWrap');
    function showProgBubble(keepOpen){
      var bub=tpProgBubble;
      if(!bub||!tpProgress)return;
      var si=parseInt(tpProgress.value)||0;
      if(si<0)si=0;
      var m=(sentences&&sentences.length>0)?sentences.length:1;
      bub.textContent='第 '+(si+1)+' / '+m+' 句';
      var pct=(m>1)?(si/(m-1)):0;
      var track=Math.max(0,tpProgress.offsetWidth-progThumbHalf*2);
      bub.style.left=(pct*track+progThumbHalf)+'px';
      if(progWrap)progWrap.classList.add('is-dragging');
      if(bub._hideT){clearTimeout(bub._hideT);bub._hideT=null;}
      if(!keepOpen){bub._hideT=setTimeout(function(){hideProgBubble();},1200);}
    }
    function hideProgBubble(){
      if(tpProgBubble&&tpProgBubble._hideT){clearTimeout(tpProgBubble._hideT);tpProgBubble._hideT=null;}
      if(progWrap)progWrap.classList.remove('is-dragging');
    }
    function seekProg(){
      var si=parseInt(tpProgress.value)||0;
      if(si<0)si=0;
      if(!sentences||si>=sentences.length)return;
       
      var _t=(sentences[si]&&sentences[si].text)?sentences[si].text:'';
      if(_t)speak(si,undefined,_t);else speak(si);
    }
    tpProgress.addEventListener('input',function(){
      progDragging=true;
      showProgBubble(false);
      if(speaking&&!paused&&Date.now()-progLastApply>=300){progLastApply=Date.now();seekProg();}
    });
    tpProgress.addEventListener('change',function(){
      progDragging=false;
      showProgBubble(false);
      progLastApply=Date.now();
      seekProg();
    });
    tpProgress.addEventListener('mouseenter',function(){progHover=true;showProgBubble(true);});
    tpProgress.addEventListener('mousemove',function(){progHover=true;showProgBubble(true);});
    tpProgress.addEventListener('mouseleave',function(){progHover=false;hideProgBubble();});
    tpProgress.addEventListener('blur',function(){progHover=false;hideProgBubble();});
    if(progWrap)progWrap.addEventListener('mouseleave',function(){progHover=false;hideProgBubble();});
  }
   
  if(playerEl){
    playerEl.addEventListener('mousedown',function(e){
      var t=e.target;
      if(t&&t.closest&&t.closest('#tpVol'))return;
      if(t&&t.closest&&t.closest('#tpProgress'))return;
      e.preventDefault();
    });
    playerEl.addEventListener('selectstart',function(e){e.preventDefault();});
  }
   
  function saveVol(v){
    v=parseFloat(v);if(isNaN(v)||v<=0)return;           
    try{localStorage.setItem(TVOLKEY,String(Math.round(v)));}catch(e){}
  }
  (function(){if(!tpVol)return;var sv=null;try{sv=localStorage.getItem(TVOLKEY);}catch(e){}
    var nv=(sv===null||sv===undefined)?NaN:parseFloat(sv),dirty=false;
    if(isNaN(nv)||nv<=0){nv=100;dirty=true;}
    nv=Math.max(0,Math.min(100,nv));
    tpVol.value=String(nv);chosenVol=nv/100;updateVolIcon();
    if(dirty){saveVol(nv);}
  })();
  updateVolIcon();
   
  (function(){if(!rateSel)return;var sv=null;try{sv=localStorage.getItem(TRATEKEY);}catch(e){}
    if(sv!==null&&sv!==undefined){var nv=parseFloat(sv);
      if(!isNaN(nv)){var ok=false,i;
        for(i=0;i<rateSel.options.length;i++){if(parseFloat(rateSel.options[i].value)===nv){ok=true;break;}}
        if(ok){rateSel.value=String(nv);rate=nv;}}}})();
  if(stopBtn)stopBtn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();stop();});
  if(rateSel)rateSel.addEventListener('change',applyRate);
   
   
  (function(){
    if(!nextChk&&!loopChk)return;
    var sv=null;
    if(nextChk){
      try{sv=localStorage.getItem(TNEXTKEY);}catch(e){}
      if(sv!==null&&sv!==undefined){nextChk.checked=(sv==='1');}
      nextChk.addEventListener('change',function(){
        if(nextChk.checked&&loopChk){
          loopChk.checked=false;
          try{localStorage.setItem(TLOOPKEY,'0');}catch(e){}
        }
        try{localStorage.setItem(TNEXTKEY,nextChk.checked?'1':'0');}catch(e){}
      });
    }
    if(loopChk){
      try{sv=localStorage.getItem(TLOOPKEY);}catch(e){}
      if(sv!==null&&sv!==undefined){loopChk.checked=(sv==='1');}
      loopChk.addEventListener('change',function(){
        if(loopChk.checked&&nextChk){
          nextChk.checked=false;
          try{localStorage.setItem(TNEXTKEY,'0');}catch(e){}
        }
        try{localStorage.setItem(TLOOPKEY,loopChk.checked?'1':'0');}catch(e){}
      });
    }
     
    if(nextChk&&loopChk&&nextChk.checked&&loopChk.checked){
      nextChk.checked=false;
      try{localStorage.setItem(TNEXTKEY,'0');}catch(e){}
    }
  })();
   
  (function(){
    if(!skipTableChk&&!skipGlossChk)return;
    var sv=null;
    if(skipTableChk){
      try{sv=localStorage.getItem(TSKIPTABLEKEY);}catch(e){}
      if(sv!==null&&sv!==undefined){skipTableChk.checked=(sv==='1');}
      skipTableChk.addEventListener('change',function(){
        try{localStorage.setItem(TSKIPTABLEKEY,skipTableChk.checked?'1':'0');}catch(e){}
      });
    }
    if(skipGlossChk){
      try{sv=localStorage.getItem(TSKIPGLOSSKEY);}catch(e){}
      if(sv!==null&&sv!==undefined){skipGlossChk.checked=(sv==='1');}
      skipGlossChk.addEventListener('change',function(){
        try{localStorage.setItem(TSKIPGLOSSKEY,skipGlossChk.checked?'1':'0');}catch(e){}
      });
    }
  })();
  if(voiceSel)voiceSel.addEventListener('change',function(){
     
    var val=voiceSel.value||'';
    if(val){try{localStorage.setItem(TVKEY,val);}catch(e){}}
    applyVoice();
     
    setVoiceTip('如果长时间没有声音，可能当前音色暂时无法使用，请更换音色。');
  });
  if(cursorBtn)cursorBtn.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
     
    var c=currentNote(),si=cursorSentIdx(c.anchor);
    if(si<0){setStatus('未找到光标位置，将从开头朗读');si=0;}
    if(speaking){batchId++;try{syn.cancel();}catch(e){}finished=true;speaking=false;paused=false;clearHL();}
    if(lastSentAnchor){playAt(lastSentAnchor,si,lastSentText);}
    else{speak(si);}
  });
   
  document.addEventListener('click',function(e){
    var btn=e.target.closest&&e.target.closest('.gk-tts-title-btn');
    if(!btn)return;
    e.preventDefault();e.stopPropagation();
    playNote(btn.getAttribute('data-anchor'));
  });
  // 光标上方「从当前句子朗读」按钮：从光标所在句子开始朗读
  document.addEventListener('click',function(e){
    var rb=e.target.closest&&e.target.closest('.tts-caret-read');
    if(!rb)return;
    e.preventDefault();e.stopPropagation();
    var a=lastSentAnchor, si=lastSentIdx, tx=lastSentText;
    if(!a||si<0){ return; }
    if(window.__gkCaretReadBtn)window.__gkCaretReadBtn.classList.remove('on');
    playAt(a,si,tx);
  },true);
  document.addEventListener('click',function(e){
    if(!panel.classList.contains('open'))return;var t=e.target;
    if(panel.contains(t)||(fab&&fab.contains(t)))return;
     
    if(t&&t.closest&&t.closest('article.note'))return;
    closePanel();
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&panel.classList.contains('open'))closePanel();
  });
})();
