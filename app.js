const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const q=$("#q"),sel=$("#filter"),buckets=$$(".bucket"),chapters=$$(".chap"),canonical=$('link[rel=canonical]').href;
function normal(s){return s.normalize("NFKC").toLowerCase().replace(/[\u0591-\u05bd\u05bf\u05c1-\u05c2״׳"']/g,"").replace(/[-־–]/g," ")}
const pages=buckets.map(b=>({b,id:b.dataset.id,c:Array.from(b.querySelectorAll(".chap")).map(c=>({c,a:Array.from(c.querySelectorAll(".links a")).map(a=>({a,words:normal([b.dataset.name,b.dataset.extra,c.querySelector("summary").textContent,a.textContent].join(" "))}))}))}));
const modelHash=()=>{const p=new URLSearchParams();if(sel.value)p.set("project",sel.value);if(q.value.trim())p.set("q",q.value.trim());return "#models"+(p.size?"?"+p:"")};
function apply(write){let count=0;const terms=normal(q.value.trim()).split(/\s+/).filter(Boolean);
 for(const {b,id,c:cs} of pages){let projectCount=0;for(const {c,a:as} of cs){let cc=0;for(const {a,words} of as){const ok=(!sel.value||id===sel.value)&&terms.every(t=>words.includes(t));a.hidden=!ok;if(ok)cc++}c.hidden=!cc;c.open=!!cc&&terms.length>0;projectCount+=cc}b.hidden=!projectCount;b.open=!!projectCount&&(!!sel.value||terms.length>0);count+=projectCount}
 $("#empty").hidden=!!count;$("#found").textContent=count.toLocaleString("he-IL")+" מבטים"+(sel.value?" · "+sel.selectedOptions[0].text:"");if(write)history.replaceState(null,"",modelHash())}
function readHash(scroll=false){const hash=location.hash.slice(1);if(hash==="models"||hash.startsWith("models?")){const p=new URLSearchParams(hash.split("?")[1]||"");sel.value=buckets.some(b=>b.dataset.id===p.get("project"))?p.get("project"):"";q.value=p.get("q")||"";apply(false);if(scroll)$("#models").scrollIntoView()}else if(hash.startsWith("list-")){const b=document.getElementById(hash);if(b?.classList.contains("bucket")){sel.value=b.dataset.id;q.value="";apply(false);if(scroll)$("#models").scrollIntoView()}}}
$("#share").hidden=false;$(".filters").hidden=false;apply(false);readHash(true);addEventListener("hashchange",()=>readHash(true));addEventListener("pageshow",e=>{if(e.persisted)readHash(false)});
q.oninput=()=>apply(true);sel.onchange=()=>apply(true);$("#reset").onclick=()=>{q.value="";sel.value="";apply(true);q.focus()};
for(const a of $$("[data-browse]")){a.href="#models?project="+a.dataset.browse;a.addEventListener("click",()=>setTimeout(()=>readHash(true),0))}
$("[data-search]").addEventListener("click",()=>setTimeout(()=>q.focus({preventScroll:true}),0));
let timer;function notice(s){$("#toast").textContent=s;clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",2600)}
async function share(filtered){const url=canonical+(filtered?modelHash():"");try{if(navigator.share){await navigator.share({title:"פרוייקטי יצחקי",url});return}await navigator.clipboard.writeText(url);notice("הקישור הועתק")}catch(e){if(e.name==="AbortError")return;$("#copylink").value=url;$("#copy").showModal();$("#copylink").select()}}
$("#share").onclick=()=>share(false);$("#filteredShare").onclick=()=>share(true);$("#done").onclick=()=>$("#copy").close();
