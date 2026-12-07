 /* =====================================================================
   Tradely: a PRACTICE stock trading simulator.
   - All companies are fictional, prices are randomly generated, and the
     money is virtual. Nothing here is real market data or financial advice.
   - Your account is saved in this browser (localStorage).
   To build a real brokerage you would need licensed market data, a regulated
   broker and a secure backend. This code is for learning only.
   ===================================================================== */
var START_CASH=1000000, FEE=0.002, MIN_FEE=10, TICK_MS=2000, HIST=200;
var STOCKS=[
 {s:"NVLB",n:"Nuvo Labs",sec:"Technology",p:1850,v:.012,c:"#6366f1",d:"Software tools for growing teams."},
 {s:"SWFT",n:"SwiftPay",sec:"Finance",p:940,v:.014,c:"#0ea5e9",d:"Digital payments for small businesses."},
 {s:"KORA",n:"Kora Bank",sec:"Finance",p:610,v:.007,c:"#14b8a6",d:"A steady retail bank with a wide branch network."},
 {s:"GFAG",n:"GreenField Agro",sec:"Agriculture",p:420,v:.009,c:"#16a34a",d:"Palm oil, farming and milling operations."},
 {s:"SUNF",n:"SunRise Foods",sec:"Consumer",p:275,v:.008,c:"#f59e0b",d:"Packaged foods sold in shops across the country."},
 {s:"CARE",n:"CarePlus Health",sec:"Healthcare",p:1320,v:.01,c:"#ec4899",d:"Clinics, pharmacies and diagnostics."},
 {s:"HRZN",n:"Horizon Energy",sec:"Energy",p:780,v:.013,c:"#f97316",d:"Solar and wind projects plus power distribution."},
 {s:"BLUE",n:"Bluewave Telecom",sec:"Technology",p:365,v:.01,c:"#3b82f6",d:"Mobile and broadband services."},
 {s:"ATLS",n:"Atlas Logistics",sec:"Logistics",p:515,v:.011,c:"#8b5cf6",d:"Trucking, warehousing and last-mile delivery."},
 {s:"CNBX",n:"Cinebox Media",sec:"Media",p:690,v:.016,c:"#e11d48",d:"Streaming films and series with a growing audience."},
 {s:"PXLS",n:"Pixel Studios",sec:"Media",p:240,v:.018,c:"#a855f7",d:"Animation and game studio with big hits and big risks."},
 {s:"BRKS",n:"Brookside Estates",sec:"Real Estate",p:1050,v:.006,c:"#64748b",d:"Homes and offices in growing cities."}
];
var SECTORS=[["Technology","1518770660439-4636190af475"],["Finance","1501167786227-4cba60f6d58f"],["Agriculture","1500382017468-9049fed747ef"],["Energy","1473341304170-971dccb5ac1e"],["Healthcare","1576091160399-112ba8d25d1d"],["Media","1489599849927-2ee91cede3ba"],["Consumer","1504674900247-0877df9cc836"],["Logistics","1601584115197-04ecc0da31d4"]];
var $=function(i){return document.getElementById(i)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function say(m){var t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(function(){t.hidden=true},2600)}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function naira(n,dp){return (n<0?"−":"")+"₦"+Math.abs(n).toLocaleString(undefined,{minimumFractionDigits:dp||0,maximumFractionDigits:dp||0})}
function pct(n){return (n>=0?"+":"−")+Math.abs(n).toFixed(2)+"%"}
function today(){return new Date().toISOString().slice(0,10)}
function randn(){var u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function sym(s){return STOCKS.filter(function(x){return x.s===s})[0]}

/* ---------- prices (simulated) ---------- */
var PX=jget("tradely_px",{});
STOCKS.forEach(function(st){
  var r=PX[st.s];
  if(!r||!r.h||r.h.length<20){var h=[st.p];for(var i=1;i<HIST;i++)h.unshift(Math.max(1,+(h[0]/(1+st.v*randn()*.8)).toFixed(2)));r={p:h[HIST-1],open:h[HIST-1],day:today(),h:h}}
  if(r.day!==today()){r.open=r.p;r.day=today()}
  PX[st.s]=r;
});
function price(s){return PX[s].p}
function chg(s){var r=PX[s];return (r.p/r.open-1)*100}
function tick(){
  STOCKS.forEach(function(st){var r=PX[st.s],base=st.p;
    var np=r.p*(1+st.v*randn()*.55+(base-r.p)/base*.004);np=Math.max(1,+np.toFixed(2));r.p=np;r.h.push(np);if(r.h.length>HIST)r.h.shift()});
  if(++ticks%5===0)jset("tradely_px",PX);
  paint();
}
var ticks=0,timer=null,paused=false;

/* ---------- account ---------- */
var S=jget("tradely_acct",null)||{cash:START_CASH,hold:{},tx:[],watch:["NVLB","CNBX"],realized:0};
function saveS(){jset("tradely_acct",S)}
function fee(v){return Math.max(MIN_FEE,+(v*FEE).toFixed(2))}
function holdVal(){return Object.keys(S.hold).reduce(function(a,k){return a+S.hold[k].q*price(k)},0)}
function invested(){return Object.keys(S.hold).reduce(function(a,k){return a+S.hold[k].q*S.hold[k].avg},0)}
function totalVal(){return S.cash+holdVal()}
function totalPL(){return totalVal()-START_CASH}

/* ---------- small ui helpers ---------- */
function logo(st,cls){return '<i class="'+(cls||"lg")+'" style="background:'+st.c+'">'+esc(st.s.slice(0,2))+'</i>'}
function spark(s,w,h,n){
  var a=PX[s].h.slice(-(n||30)),mn=Math.min.apply(null,a),mx=Math.max.apply(null,a),sp=mx-mn||1,c=a[a.length-1]>=a[0]?"#00d68f":"#ff5470";
  var pts=a.map(function(v,i){return (i/(a.length-1)*w).toFixed(1)+","+(h-2-(v-mn)/sp*(h-4)).toFixed(1)}).join(" ");
  return '<svg class="spark sp" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+pts+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}

/* ---------- market list ---------- */
var F={q:"",sec:"",sort:"sym",w:"all"};
$("sec").innerHTML='<option value="">All sectors</option>'+SECTORS.map(function(x){return "<option>"+x[0]+"</option>"}).join("")+"<option>Real Estate</option>";
function listStocks(){
  var q=F.q.toLowerCase(),l=STOCKS.filter(function(x){return (!q||(x.n+" "+x.s).toLowerCase().indexOf(q)>-1)&&(!F.sec||x.sec===F.sec)&&(F.w==="all"||(F.w==="watch"&&S.watch.indexOf(x.s)>-1)||(F.w==="held"&&S.hold[x.s]))});
  var by={sym:function(a,b){return a.s.localeCompare(b.s)},chg:function(a,b){return Math.abs(chg(b.s))-Math.abs(chg(a.s))},up:function(a,b){return chg(b.s)-chg(a.s)},down:function(a,b){return chg(a.s)-chg(b.s)},price:function(a,b){return price(b.s)-price(a.s)}};
  return l.sort(by[F.sort]);
}
function drawMarket(){
  var l=listStocks();
  $("slist").innerHTML=l.length?l.map(function(x){var c=chg(x.s),w=S.watch.indexOf(x.s)>-1;
    return '<div class="sr" role="button" tabindex="0" data-sym="'+x.s+'" aria-label="Trade '+esc(x.n)+'">'+logo(x)+'<div class="nm"><b>'+esc(x.n)+'</b><small>'+x.s+(S.hold[x.s]?' · you own '+S.hold[x.s].q:'')+'</small></div><span class="sc"><small>'+esc(x.sec)+'</small></span>'+spark(x.s,100,34)+'<b class="pr">'+naira(price(x.s),2)+'</b><span class="cg '+(c>=0?"up":"down")+'">'+pct(c)+'</span><span class="tb"><button class="star" data-star="'+x.s+'" aria-label="'+(w?"Remove from":"Add to")+' watchlist">'+(w?"★":"☆")+'</button></span></div>'}).join(""):'<div class="empty">No stocks match your filters.</div>';
}
$("q").addEventListener("input",function(){F.q=$("q").value.trim();drawMarket()});
$("sec").addEventListener("change",function(){F.sec=$("sec").value;drawMarket()});
$("sort").addEventListener("change",function(){F.sort=$("sort").value;drawMarket()});
$("wChips").addEventListener("click",function(e){var w=e.target.dataset.w;if(!w)return;F.w=w;document.querySelectorAll("#wChips .chip").forEach(function(c){c.classList.toggle("on",c===e.target)});drawMarket()});
$("live").onclick=function(){paused=!paused;$("live").textContent=paused?"▶ Resume":"⏸ Pause";$("live").setAttribute("aria-pressed",!paused);say(paused?"Prices paused":"Prices live")};

/* ---------- home ---------- */
$("sectors").innerHTML=SECTORS.map(function(x){var n=STOCKS.filter(function(s){return s.sec===x[0]}).length;return '<button class="ct" data-sector="'+x[0]+'"><img src="https://images.unsplash.com/photo-'+x[1]+'?auto=format&fit=crop&w=500&h=375&q=70" alt="'+x[0]+' sector" loading="lazy" data-e="📊"><span>'+x[0]+'<small>'+n+' stock'+(n===1?"":"s")+'</small></span></button>'}).join("");
function moverRow(x){var c=chg(x.s);return '<button class="mr" data-sym="'+x.s+'">'+logo(x)+'<span class="t"><b>'+esc(x.n)+'</b><small>'+x.s+'</small></span><span><b>'+naira(price(x.s),2)+'</b><br><small class="'+(c>=0?"up":"down")+'">'+pct(c)+'</small></span></button>'}
function drawHome(){
  var l=STOCKS.slice().sort(function(a,b){return chg(b.s)-chg(a.s)});
  $("gainers").innerHTML=l.slice(0,3).map(moverRow).join("");$("losers").innerHTML=l.slice(-3).reverse().map(moverRow).join("");
  $("hCash").textContent=naira(S.cash);$("hVal").textContent=naira(totalVal());var pl=totalPL();$("hPl").textContent=naira(pl)+" ("+pct(pl/START_CASH*100)+")";$("hPl").className=pl>=0?"up":"down";$("hCnt").textContent=STOCKS.length;
}
function drawTicker(){var h=STOCKS.map(function(x){var c=chg(x.s);return '<span>'+x.s+' '+naira(price(x.s),2)+' <i class="'+(c>=0?"u":"d")+'">'+(c>=0?"▲":"▼")+' '+Math.abs(c).toFixed(2)+'%</i></span>'}).join("");$("ticker").innerHTML=h+h}

/* ---------- portfolio ---------- */
function drawPortfolio(){
  var hv=holdVal(),tv=totalVal(),inv=invested(),pl=tv-START_CASH;
  $("pVal").textContent=naira(tv);$("pCash").textContent=naira(S.cash);$("pInv").textContent=naira(inv);$("pPl").textContent=naira(pl)+" ("+pct(pl/START_CASH*100)+")";$("pPl").className=pl>=0?"up":"down";
  var ks=Object.keys(S.hold);
  $("hold").innerHTML=ks.length?'<div class="twrap"><table class="tbl"><thead><tr><th>Stock</th><th>Shares</th><th>Avg cost</th><th>Price</th><th>P/L</th><th></th></tr></thead><tbody>'+ks.map(function(k){var h=S.hold[k],x=sym(k),p=price(k),g=(p/h.avg-1)*100;
    return '<tr><td><b>'+k+'</b><small>'+esc(x.n)+'</small></td><td>'+h.q+'</td><td>'+naira(h.avg,2)+'</td><td>'+naira(p,2)+'</td><td class="'+(g>=0?"up":"down")+'">'+naira((p-h.avg)*h.q)+'<br><small>'+pct(g)+'</small></td><td><button class="btn out sm" data-sym="'+k+'">Trade</button></td></tr>'}).join("")+'</tbody></table></div>':'<div class="empty">You don’t own any stocks yet.<br><br><a class="btn" href="#market">Browse the market</a></div>';
  var rows=ks.map(function(k){return {n:k,v:S.hold[k].q*price(k),c:sym(k).c}}).concat([{n:"Cash",v:S.cash,c:"#64748b"}]).sort(function(a,b){return b.v-a.v});
  $("alloc").innerHTML=rows.map(function(r){var p=tv?r.v/tv*100:0;return '<div class="ab"><div class="l"><span>'+r.n+'</span><b>'+p.toFixed(1)+'%</b></div><div class="bar"><i style="width:'+p.toFixed(1)+'%;background:'+r.c+'"></i></div></div>'}).join("");
  $("hist").innerHTML=S.tx.length?'<div class="twrap"><table class="tbl"><thead><tr><th>Order</th><th>Shares</th><th>Price</th><th>Fee</th><th>Total</th></tr></thead><tbody>'+S.tx.slice(0,25).map(function(t){return '<tr><td><b class="'+(t.side==="buy"?"up":"down")+'">'+t.side.toUpperCase()+' '+t.s+'</b><small>'+new Date(t.ts).toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+'</small></td><td>'+t.q+'</td><td>'+naira(t.p,2)+'</td><td>'+naira(t.fee,2)+'</td><td>'+naira(t.total,2)+'</td></tr>'}).join("")+'</tbody></table></div>':'<div class="empty">No orders yet. Your trades will appear here.</div>';
  $("hdrCash").textContent=naira(S.cash);
}
$("reset").onclick=function(){if(!confirm("Reset your practice account? You’ll get ₦1,000,000 again and lose your holdings and history."))return;S={cash:START_CASH,hold:{},tx:[],watch:["NVLB","CNBX"],realized:0};saveS();paint(true);say("Account reset")};

/* ---------- trade modal ---------- */
var T={s:null,side:"buy",range:100};
function chartSvg(s,n){
  var a=PX[s].h.slice(-n),mn=Math.min.apply(null,a),mx=Math.max.apply(null,a),sp=mx-mn||1,up=a[a.length-1]>=a[0],c=up?"#00d68f":"#ff5470";
  var pts=a.map(function(v,i){return [(i/(a.length-1)*600),(10+(1-(v-mn)/sp)*175)]});var line=pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ");
  $("chart").innerHTML='<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c+'" stop-opacity=".35"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><polygon points="0,200 '+line+' 600,200" fill="url(#cg)"/><polyline points="'+line+'" fill="none" stroke="'+c+'" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
}
function maxBuy(){var p=price(T.s);var q=Math.floor(S.cash/(p*(1+FEE)));while(q>0&&p*q+fee(p*q)>S.cash)q--;return Math.max(0,q)}
function qtyVal(){var q=parseInt($("qty").value,10);return isNaN(q)||q<1?0:q}
function paintTrade(){
  if(!T.s)return;var x=sym(T.s),p=price(T.s),c=chg(T.s),q=qtyVal(),sub=p*q,f=q?fee(sub):0,buy=T.side==="buy";
  $("tPrice").textContent=naira(p,2);$("tChg").textContent=pct(c)+" today";$("tChg").className=c>=0?"up":"down";chartSvg(T.s,T.range);
  $("eSub").textContent=naira(sub,2);$("eFee").textContent=naira(f,2);$("eLbl").textContent=buy?"Total cost":"You receive";$("eTot").textContent=naira(buy?sub+f:sub-f,2);
  $("eHave").textContent=buy?"Cash available":"Shares you own";$("eHaveV").textContent=buy?naira(S.cash,2):(S.hold[T.s]?S.hold[T.s].q:0);
  $("place").textContent=(buy?"Place buy order":"Place sell order");$("place").className="btn go"+(buy?"":" sell");
  $("tStar").textContent=S.watch.indexOf(T.s)>-1?"★":"☆";
}
function openTrade(s,side){
  T.s=s;T.side=side||"buy";var x=sym(s);$("tLogo").textContent=s.slice(0,2);$("tLogo").style.background=x.c;$("tName").textContent=x.n;$("tSub").textContent=s+" · "+x.sec;$("tAbout").textContent=x.d+" (Fictional company, simulated price.)";
  $("qty").value=1;$("tErr").textContent="";document.querySelectorAll("#side button").forEach(function(b){b.classList.toggle("on",b.dataset.sd===T.side)});
  $("tm").hidden=false;document.body.style.overflow="hidden";paintTrade();
}
function closeTrade(){$("tm").hidden=true;T.s=null;document.body.style.overflow=""}
$("tx").onclick=closeTrade;$("tm").addEventListener("click",function(e){if(e.target===$("tm"))closeTrade()});
$("side").addEventListener("click",function(e){var d=e.target.dataset.sd;if(!d)return;T.side=d;document.querySelectorAll("#side button").forEach(function(b){b.classList.toggle("on",b===e.target)});$("tErr").textContent="";paintTrade()});
$("rng").addEventListener("click",function(e){var r=e.target.dataset.r;if(!r)return;T.range=+r;document.querySelectorAll("#rng button").forEach(function(b){b.classList.toggle("on",b===e.target)});paintTrade()});
$("qty").addEventListener("input",function(){$("tErr").textContent="";paintTrade()});
$("qm").onclick=function(){$("qty").value=Math.max(1,qtyVal()-1);paintTrade()};$("qp").onclick=function(){$("qty").value=qtyVal()+1;paintTrade()};
$("qmax").onclick=function(){var m=T.side==="buy"?maxBuy():(S.hold[T.s]?S.hold[T.s].q:0);$("qty").value=Math.max(1,m);paintTrade()};
$("tStar").onclick=function(){toggleWatch(T.s)};
$("place").onclick=function(){
  var q=qtyVal(),p=price(T.s),sub=p*q,f=fee(sub);if(!q)return $("tErr").textContent="Enter a whole number of shares (1 or more).";if(q>1000000)return $("tErr").textContent="That’s too many shares for one order.";
  if(T.side==="buy"){
    if(sub+f>S.cash)return $("tErr").textContent="Not enough virtual cash. You can afford up to "+maxBuy()+" shares.";
    var h=S.hold[T.s]||{q:0,avg:0};h.avg=(h.avg*h.q+sub+f)/(h.q+q);h.q+=q;S.hold[T.s]=h;S.cash-=sub+f;S.tx.unshift({side:"buy",s:T.s,q:q,p:p,fee:f,total:sub+f,ts:Date.now()});say("Bought "+q+" × "+T.s+" at "+naira(p,2));
  }else{
    var o=S.hold[T.s];if(!o||q>o.q)return $("tErr").textContent="You only own "+(o?o.q:0)+" shares of "+T.s+".";
    S.realized+=(p-o.avg)*q-f;o.q-=q;if(o.q<=0)delete S.hold[T.s];S.cash+=sub-f;S.tx.unshift({side:"sell",s:T.s,q:q,p:p,fee:f,total:sub-f,ts:Date.now()});say("Sold "+q+" × "+T.s+" at "+naira(p,2));
  }
  S.tx=S.tx.slice(0,200);saveS();$("tErr").textContent="";$("qty").value=1;paint(true);
};
function toggleWatch(s){var i=S.watch.indexOf(s);if(i>-1){S.watch.splice(i,1);say("Removed from watchlist")}else{S.watch.push(s);say("Added to watchlist ★")}saveS();paint(true)}

/* ---------- paint + clicks ---------- */
function paint(force){
  $("hdrCash").textContent=naira(S.cash);drawTicker();
  var pg=document.body.dataset.page;
  if(pg==="home"||force)drawHome();if(pg==="market"||force)drawMarket();if(pg==="portfolio"||force)drawPortfolio();
  if(T.s)paintTrade();
}
document.addEventListener("click",function(e){
  var t=e.target,b;
  if(b=t.closest("[data-star]")){e.stopPropagation();toggleWatch(b.dataset.star);return}
  if(b=t.closest("[data-sym]")){openTrade(b.dataset.sym);return}
  if(b=t.closest("[data-sector]")){F.sec=b.dataset.sector;$("sec").value=F.sec;location.hash="#market";drawMarket();return}
  if(nav.classList.contains("open")&&!t.closest("#nav"))closeNav();
});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){if(!$("tm").hidden)closeTrade();else closeNav()}
  if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("sr")){e.preventDefault();openTrade(e.target.dataset.sym)}
});

/* ---------- contact, images, menu, routing ---------- */
$("cs").onclick=function(){location.href="mailto:hello@tradely.example?subject="+encodeURIComponent("Message from "+($("cn").value||"website"))+"&body="+encodeURIComponent($("ct").value)};
document.addEventListener("error",function(e){
  var im=e.target;if(im.tagName!=="IMG"||im.dataset.failed)return;im.dataset.failed=1;
  im.src="data:image/svg+xml;utf8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#1a2a5a"/><text x="200" y="175" font-size="90" text-anchor="middle">'+(im.dataset.e||"📈")+'</text></svg>');
},true);
var bg=$("bg"),nav=$("nav");
function closeNav(){nav.classList.remove("open");bg.classList.remove("open");bg.setAttribute("aria-expanded","false");document.body.classList.remove("menu-open")}
bg.onclick=function(e){e.stopPropagation();var o=nav.classList.toggle("open");bg.classList.toggle("open",o);document.body.classList.toggle("menu-open",o);bg.setAttribute("aria-expanded",o)};
window.addEventListener("resize",function(){if(window.innerWidth>820)closeNav()});
function route(){
  var p=(location.hash||"#home").slice(1);if(["home","market","portfolio","learn","contact"].indexOf(p)<0)p="home";
  document.body.dataset.page=p;document.querySelectorAll("nav.links a").forEach(function(a){a.classList.toggle("on",a.dataset.p===p)});closeNav();window.scrollTo(0,0);paint(true);
}
window.addEventListener("hashchange",route);
document.addEventListener("visibilitychange",function(){if(!document.hidden)paint(true)});
$("yr").textContent=new Date().getFullYear();
route();saveS();jset("tradely_px",PX);
timer=setInterval(function(){if(!paused&&!document.hidden)tick()},TICK_MS);