const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const state = {
  tariff: 220,
  target: 35,
  batteryCapacity: 25,
  solarKw: 6.8,
  solarToday: 31.4,
  consumptionToday: 28.7,
  batteryPct: 78,
  gridKwh: 4.2,
  loadKw: 6.2
};

const stalls = Array.from({length:25}, (_,i) => {
  const base = [42.5,37.8,51.2,35.4,46.7,29.8,54.1,40.2,33.6,48.9,39.4,44.6,52.7,31.5,47.2,36.8,43.1,55.3,28.9,41.6,38.5,46.1,34.7,49.5,37.1][i];
  const status = i === 13 ? "warning" : i === 22 ? "offline" : "online";
  return {id:i+1, usage:base, status, today:(base/30)*(.82+Math.random()*.3)};
});

const faults = [
  {id:1,type:"danger",title:"High current detected — Stall 14",desc:"Consumption is above the configured threshold. Inspect connected equipment.",time:"8 minutes ago",action:"Acknowledge"},
  {id:2,type:"danger",title:"Meter communication interruption — Stall 23",desc:"No telemetry received from smart meter for 6 minutes.",time:"13 minutes ago",action:"Retry"},
  {id:3,type:"warning",title:"Battery temperature warning",desc:"Battery temperature is approaching the configured warning threshold.",time:"31 minutes ago",action:"Monitor"},
  {id:4,type:"resolved",title:"Temporary inverter overload",desc:"Load returned to normal after automatic management response.",time:"1 hour ago",action:"Resolved"}
];

const titles = {overview:"Power Overview",energy:"Energy Management",stalls:"25 Stall Monitoring",billing:"Billing Center",faults:"Fault Center",reports:"Energy Reports",settings:"System Settings"};

function money(n){return "₦" + Math.round(n).toLocaleString("en-NG");}
function showToast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}

function navigate(section){
  $$(".page-section").forEach(x=>x.classList.toggle("active",x.id===section));
  $$(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.section===section));
  $("#pageTitle").textContent=titles[section]||"Smart Power";
  window.scrollTo({top:0,behavior:"smooth"});
  if(section==="stalls") renderStalls();
  if(section==="billing") renderBilling();
  if(section==="faults") renderFaults();
}
$$(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{navigate(btn.dataset.section);$("#sidebar").classList.remove("open")}));
$$(".text-btn").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.section)));
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));

function updateClock(){
  const d=new Date();
  $("#clock").textContent=d.toLocaleTimeString("en-US",{hour12:false});
}
setInterval(updateClock,1000); updateClock();

function updateMetrics(){
  $("#solarKw").textContent=state.solarKw.toFixed(1)+" kW";
  $("#solarToday").textContent=state.solarToday.toFixed(1)+" kWh today";
  $("#batteryPct").textContent=Math.round(state.batteryPct)+"%";
  $("#batteryKwh").textContent=(state.batteryPct/100*state.batteryCapacity).toFixed(1)+" / "+state.batteryCapacity+" kWh";
  $("#loadKw").textContent=state.loadKw.toFixed(1)+" kW";
  $("#flowSolar").textContent=state.solarKw.toFixed(1)+" kW";
  $("#flowBattery").textContent=Math.round(state.batteryPct)+"%";
  $("#flowLoad").textContent=state.loadKw.toFixed(1)+" kW";
  $("#energySolar").textContent=state.solarToday.toFixed(1)+" kWh";
  $("#energyConsumption").textContent=state.consumptionToday.toFixed(1)+" kWh";
  $("#energyBattery").textContent=(state.batteryPct/100*state.batteryCapacity).toFixed(1)+" kWh";
  $("#energyGrid").textContent=state.gridKwh.toFixed(1)+" kWh";
  $("#tariffDisplay").textContent=money(state.tariff)+"/kWh";
  $("#monthlyEnergy").textContent="1,050 kWh";
  $("#monthlyRevenue").textContent=money(1050*state.tariff);
  $("#lastUpdate").textContent="just now";
}

function renderActivity(){
  const items=[
    ["☀","Solar output updated","6.8 kW generated","2 min ago"],
    ["▦","Stall 07 meter reading","1.18 kWh recorded","5 min ago"],
    ["!","Stall 14 warning","High current detected","8 min ago"],
    ["🔋","Battery status","78% — healthy","10 min ago"],
    ["✓","Daily billing sync","25 meters processed","16 min ago"]
  ];
  $("#activityList").innerHTML=items.map(x=>`<div class="activity"><div class="activity-icon">${x[0]}</div><div><strong>${x[1]}</strong><small>${x[2]} • ${x[3]}</small></div></div>`).join("");
}

function renderStalls(filter=""){
  const q=filter.toLowerCase();
  const list=stalls.filter(s=>`stall ${String(s.id).padStart(2,"0")}`.includes(q));
  $("#stallGrid").innerHTML=list.map(s=>`
    <article class="stall-card" data-stall="${s.id}">
      <div class="stall-top"><h3>Stall ${String(s.id).padStart(2,"0")}</h3><span class="status-dot ${s.status==="online"?"online":s.status==="warning"?"warning-dot":"offline"}"></span></div>
      <small>${s.status==="online"?"Online":s.status==="warning"?"Warning":"Offline"} • Smart meter</small>
      <strong>${s.usage.toFixed(1)} <small>kWh/month</small></strong>
      <div class="mini-bar"><i style="width:${Math.min(100,s.usage/60*100)}%"></i></div>
      <small>Today: ${s.today.toFixed(2)} kWh</small>
    </article>`).join("");
  $$("#stallGrid .stall-card").forEach(card=>card.addEventListener("click",()=>{
    const s=stalls.find(x=>x.id==card.dataset.stall);
    showToast(`Stall ${String(s.id).padStart(2,"0")}: ${s.usage.toFixed(1)} kWh/month • ${money(s.usage*state.tariff)}`);
  }));
}

function renderBilling(filter=""){
  const q=filter.toLowerCase();
  const list=stalls.filter(s=>`stall ${String(s.id).padStart(2,"0")}`.includes(q));
  $("#billingBody").innerHTML=list.map(s=>`<tr>
    <td><strong>Stall ${String(s.id).padStart(2,"0")}</strong></td>
    <td><span class="table-status ${s.status==="warning"?"warn":""}">${s.status}</span></td>
    <td>${s.usage.toFixed(1)} kWh</td><td>${money(state.tariff)}</td><td><strong>${money(s.usage*state.tariff)}</strong></td>
    <td>30 Sep 2026</td><td><button class="bill-btn" onclick="window.generateBill(${s.id})">Generate</button></td>
  </tr>`).join("");
}
window.generateBill=id=>{const s=stalls.find(x=>x.id===id);showToast(`Bill generated for Stall ${String(id).padStart(2,"0")}: ${money(s.usage*state.tariff)}`)};

function renderFaults(){
  $("#faultList").innerHTML=faults.map(f=>`<article class="fault-item ${f.type==="warning"?"warning":f.type==="resolved"?"resolved":""}">
    <div class="fault-symbol">${f.type==="resolved"?"✓":"!"}</div>
    <div class="fault-info"><strong>${f.title}</strong><p>${f.desc}</p><small>${f.time}</small></div>
    <button class="fault-action" onclick="window.handleFault(${f.id})">${f.action}</button>
  </article>`).join("");
  $("#activeFaults").textContent=faults.filter(f=>f.type==="danger").length;
  $("#alertCount").textContent=faults.filter(f=>f.type==="danger").length;
}
window.handleFault=id=>{
  const f=faults.find(x=>x.id===id);
  if(f.type!=="resolved"){f.type="resolved";f.action="Resolved";showToast("Alert marked as resolved.");renderFaults();}
  else showToast("This alert is already resolved.");
};

function drawChart(canvasId,variant=1){
  const c=$(canvasId); if(!c)return;
  const ctx=c.getContext("2d"), rect=c.getBoundingClientRect(), dpr=devicePixelRatio||1;
  c.width=rect.width*dpr;c.height=rect.height*dpr;ctx.scale(dpr,dpr);
  const w=rect.width,h=rect.height,p={l:35,r:15,t:15,b:28};
  ctx.clearRect(0,0,w,h);
  const labels=["00","03","06","09","12","15","18","21","24"];
  const solar=[0,0,0.5,4.8,8.5,7.7,5.4,1.4,0];
  const load=[1.8,1.4,1.1,2.9,5.7,6.5,7.1,5.2,2.2];
  const max=10;
  ctx.font="10px system-ui";ctx.fillStyle="#8b95a5";ctx.strokeStyle="#edf0f2";ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=p.t+(h-p.t-p.b)*(i/4);ctx.beginPath();ctx.moveTo(p.l,y);ctx.lineTo(w-p.r,y);ctx.stroke();ctx.fillText(String(max-(i*2.5).toFixed(1)),5,y+3);}
  function path(data,fill=false){
    ctx.beginPath();data.forEach((v,i)=>{const x=p.l+(w-p.l-p.r)*(i/(data.length-1)),y=p.t+(h-p.t-p.b)*(1-v/max);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
    if(fill){ctx.lineTo(w-p.r,h-p.b);ctx.lineTo(p.l,h-p.b);ctx.closePath();ctx.globalAlpha=.08;ctx.fillStyle="#1aa874";ctx.fill();ctx.globalAlpha=1}
    ctx.beginPath();data.forEach((v,i)=>{const x=p.l+(w-p.l-p.r)*(i/(data.length-1)),y=p.t+(h-p.t-p.b)*(1-v/max);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle="#1aa874";ctx.lineWidth=2.5;ctx.stroke();
  }
  path(solar,true);
  ctx.beginPath();load.forEach((v,i)=>{const x=p.l+(w-p.l-p.r)*(i/(load.length-1)),y=p.t+(h-p.t-p.b)*(1-v/max);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle="#7e8ca1";ctx.lineWidth=2;ctx.stroke();
  labels.forEach((l,i)=>{const x=p.l+(w-p.l-p.r)*(i/(labels.length-1));ctx.fillStyle="#8b95a5";ctx.fillText(l,x-6,h-8)});
}
function drawCharts(){drawChart("#energyChart");drawChart("#energyChart2")}

$("#simulateBtn").addEventListener("click",()=>{
  state.solarKw=Math.max(1,Math.min(10.4,state.solarKw+(Math.random()-.35)*1.4));
  state.loadKw=Math.max(3,Math.min(11,state.loadKw+(Math.random()-.5)*1.1));
  state.solarToday+=Math.random()*.8;
  state.consumptionToday+=Math.random()*.45;
  state.batteryPct=Math.max(20,Math.min(100,state.batteryPct+(state.solarKw>state.loadKw?1.2:-1.1)));
  state.gridKwh=Math.max(0,state.gridKwh+(state.solarKw<state.loadKw?.2:0));
  updateMetrics();showToast("Live energy readings simulated.");drawCharts();
});

$("#stallSearch").addEventListener("input",e=>renderStalls(e.target.value));
$("#billingSearch").addEventListener("input",e=>renderBilling(e.target.value));
$("#generateAllBtn").addEventListener("click",()=>showToast("25 stall bills generated successfully."));
$("#alertBtn").addEventListener("click",()=>navigate("faults"));
$("#clearFaultsBtn").addEventListener("click",()=>{faults.forEach(f=>f.type="resolved");renderFaults();showToast("Active alerts marked as resolved.")});
$("#exportBtn").addEventListener("click",()=>{
  const rows=[["Stall","Usage (kWh)","Tariff (NGN/kWh)","Amount (NGN)"],...stalls.map(s=>[`Stall ${String(s.id).padStart(2,"0")}`,s.usage.toFixed(2),state.tariff,(s.usage*state.tariff).toFixed(2)])];
  const csv=rows.map(r=>r.join(",")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="spms-billing.csv";a.click();URL.revokeObjectURL(a.href);
  showToast("Billing CSV exported.");
});
$("#downloadReportBtn").addEventListener("click",()=>{
  const text=`SMART POWER MANAGEMENT SYSTEM\nIwofe Ultra-Modern Market — 25 Stalls\n\nDaily demand target: ${state.target} kWh\nSolar capacity: 10.45 kWp\nBattery capacity: ${state.batteryCapacity} kWh\nHybrid inverter: 15 kVA\nCurrent simulated battery: ${state.batteryPct.toFixed(0)}%\nCurrent simulated solar: ${state.solarKw.toFixed(1)} kW\nMonthly estimated demand: 1,050 kWh\nTariff: ${state.tariff} NGN/kWh\nEstimated monthly billing: ${money(1050*state.tariff)}\n`;
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));a.download="spms-project-report.txt";a.click();URL.revokeObjectURL(a.href);showToast("Report exported.");
});
$("#saveSettingsBtn").addEventListener("click",()=>{
  state.tariff=Number($("#tariffInput").value)||220;
  state.target=Number($("#targetInput").value)||35;
  state.batteryCapacity=Number($("#capacityInput").value)||25;
  updateMetrics();renderBilling();showToast("System settings saved.");
});
window.addEventListener("resize",drawCharts);

updateMetrics();renderActivity();renderStalls();renderBilling();renderFaults();
setTimeout(drawCharts,100);
