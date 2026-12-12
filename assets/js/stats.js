/* 封面+编撰说明统计：单一源 data/app_stats.json，改后跑 sync_stats.py 秒级同步 */
window.GK_STATS={notes:863,wan:407.7,pages:5402,zy:314,xy:350,cs:56,gl:143};
(function(){function put(id,v){var e=document.getElementById(id);if(e)e.textContent=v;}function apply(){var s=window.GK_STATS;if(!s)return;put("gk-stat-notes",s.notes);put("gk-stat-wan",s.wan);put("gk-stat-pages",s.pages);put("gk-ed-total",s.notes);put("gk-ed-zy",s.zy);put("gk-ed-xy",s.xy);put("gk-ed-cs",s.cs);put("gk-ed-gl",s.gl);}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply);else apply();})();
