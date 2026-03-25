"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { FOOD_DB, MEAL_SLOTS, ARTICLES, PLANS } from "../../lib/data";
import { getRDA, calcBMR, calcTDEE, calcBMI, bmiCategory, nutrientStatus, calcDayTotals } from "../../lib/calc";

// ─── Design tokens ───
const C = {
  saffron:"#D4712A", saffronLt:"#FEF3E8", saffronDk:"#B55D1E",
  teal:"#0A7E82", tealLt:"#E4F5F5",
  gold:"#C9A227", goldLt:"#FDF6E3",
  green:"#22804A", red:"#C0392B", purple:"#7C5CFC",
  bg:"#F7F5F0", card:"#FFFFFF", text:"#1C1917", sub:"#78716C", border:"#E7E5E0",
};
const MC = { pro:C.teal, carb:C.saffron, fat:C.gold };

// ─── Lazy chart wrapper (loads recharts only on client) ───
function ChartWrapper({ children, height = 180 }) {
  const [charts, setCharts] = useState(null);
  useEffect(() => {
    import("recharts").then(mod => setCharts(mod));
  }, []);
  if (!charts) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: C.sub, fontSize: 13 }}>Loading chart...</div>;
  return children(charts, height);
}

export default function Home() {
  const [page, setPage] = useState("landing");
  const [profile, setProfile] = useState({ name:"", age:28, sex:"male", height:170, weight:70, activity:"moderate", diet:"vegetarian", goal:"maintenance" });
  const [meals, setMeals] = useState({});
  const [openSlot, setOpenSlot] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const [selArticle, setSelArticle] = useState(null);
  const [selPlan, setSelPlan] = useState(null);
  const [weights, setWeights] = useState([
    {date:"Mar 1",w:72.5},{date:"Mar 5",w:72.1},{date:"Mar 9",w:71.8},{date:"Mar 13",w:71.5},{date:"Mar 17",w:71.2},{date:"Mar 21",w:70.8},{date:"Mar 25",w:70.5}
  ]);
  const [newWt, setNewWt] = useState("");
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const rda = useMemo(() => getRDA(profile.age, profile.sex, profile.activity), [profile.age, profile.sex, profile.activity]);
  const bmi = useMemo(() => calcBMI(profile.weight, profile.height), [profile.weight, profile.height]);
  const bmr = useMemo(() => calcBMR(profile.weight, profile.height, profile.age, profile.sex), [profile.weight, profile.height, profile.age, profile.sex]);
  const tdee = useMemo(() => calcTDEE(bmr, profile.activity), [bmr, profile.activity]);
  const today = new Date().toISOString().split("T")[0];
  const todayMeals = meals[today] || {};
  const totals = useMemo(() => calcDayTotals(todayMeals), [todayMeals]);

  const searchResults = useMemo(() => {
    if (searchQ.length < 2) return [];
    const q = searchQ.toLowerCase();
    return FOOD_DB.filter(f => f.name.toLowerCase().includes(q) || f.aliases.some(a => a.includes(q))).slice(0, 10);
  }, [searchQ]);

  const weekData = useMemo(() => {
    const d = [];
    for (let i=6;i>=0;i--) {
      const dt = new Date(Date.now()-i*86400000);
      const ds = dt.toISOString().split("T")[0];
      const dm = meals[ds] || {};
      let cal = 0;
      Object.values(dm).forEach(items => { if(items) items.forEach(it => { cal += (it.food?.n?.cal||0)*(it.quantity||1); }); });
      d.push({ day: dt.toLocaleDateString("en-IN",{weekday:"short"}), cal: Math.round(cal), target: rda.cal });
    }
    return d;
  }, [meals, rda.cal]);

  const addFood = useCallback((food, slotId) => {
    setMeals(prev => {
      const d = {...(prev[today]||{})};
      d[slotId] = [...(d[slotId]||[]), {food, quantity:1}];
      return {...prev, [today]:d};
    });
    setSearchQ("");
    showToast("Added " + food.name);
  }, [today]);

  const removeFood = useCallback((slotId, idx) => {
    setMeals(prev => {
      const d = {...(prev[today]||{})};
      const s = [...(d[slotId]||[])];
      s.splice(idx,1);
      d[slotId] = s;
      return {...prev, [today]:d};
    });
  }, [today]);

  const logWeight = () => {
    const w = parseFloat(newWt);
    if (!w||w<20||w>300) return;
    setWeights(prev => [...prev, {date: new Date().toLocaleDateString("en-IN",{month:"short",day:"numeric"}), w}]);
    setNewWt("");
    showToast("Weight logged");
  };

  // ─── Shared UI components ───
  const Card = ({children, className="", style:s={}}) => (
    <div className={"bg-white rounded-2xl border border-[#E7E5E0] hover:shadow-sm transition-shadow " + className} style={{padding:20,...s}}>{children}</div>
  );

  const NBar = ({label, val, target, color, unit="g"}) => {
    const pct = Math.min(100, target>0?(val/target)*100:0);
    const st = nutrientStatus(val, target);
    return (
      <div style={{marginBottom:10}}>
        <div className="flex justify-between mb-1">
          <span className="text-sm font-medium">{label}</span>
          <span className="text-xs" style={{color:C.sub}}>{Math.round(val)}{unit}/{target}{unit} <span style={{color:st.color}} className="font-semibold">({st.label})</span></span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{background:"#EEEEE6"}}>
          <div className="h-full rounded-full" style={{width: pct + "%", background:color||C.teal, transition:"width 0.5s ease"}} />
        </div>
      </div>
    );
  };

  const Tag = ({children, bg, color:col}) => (
    <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold" style={{background:bg||C.tealLt,color:col||C.teal}}>{children}</span>
  );

  // ═══════════════════════════════════════
  // LANDING PAGE
  // ═══════════════════════════════════════
  if (page === "landing") return (
    <div className="min-h-screen" style={{background:C.bg}}>
      <nav className="sticky top-0 z-50 backdrop-blur-md border-b flex items-center justify-between px-[5%] py-3.5" style={{background:"rgba(247,245,240,.92)",borderColor:C.border}}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{background:"linear-gradient(135deg,"+C.saffron+","+C.gold+")"}}>🍱</div>
          <span className="text-xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>NutriSetu</span>
        </div>
        <button onClick={()=>setPage("dashboard")} className="px-5 py-2 rounded-lg text-white text-sm font-semibold cursor-pointer hover:-translate-y-0.5 transition-transform" style={{background:"linear-gradient(135deg,"+C.saffron+","+C.saffronDk+")"}}>Start Tracking →</button>
      </nav>

      <section className="text-center px-[5%] pt-20 pb-14 max-w-[1100px] mx-auto">
        <div className="fade-up inline-block px-4 py-1 rounded-full text-sm font-semibold mb-5" style={{background:C.tealLt,color:C.teal}}>🇮🇳 India-First • ICMR-NIN Data • 80+ Foods • 28 Nutrients</div>
        <h1 className="fade-up-d1 mx-auto mb-5 font-bold" style={{fontFamily:"'Fraunces',serif",fontSize:"clamp(30px,5vw,52px)",lineHeight:1.15,maxWidth:750}}>
          Track Indian Food.<br/>Understand Your Nutrition.<br/><span style={{color:C.saffron}}>Live Healthier.</span>
        </h1>
        <p className="fade-up-d2 mx-auto mb-8 text-lg" style={{color:C.sub,maxWidth:580,lineHeight:1.7}}>From roti-sabzi to biryani, chai to coconut water — NutriSetu tracks every Indian dish with authentic IFCT 2017 nutrient data.</p>
        <div className="fade-up-d3 flex gap-3 justify-center flex-wrap">
          <button onClick={()=>setPage("dashboard")} className="px-8 py-3.5 rounded-xl text-white font-semibold text-base cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition-all" style={{background:"linear-gradient(135deg,"+C.saffron+","+C.saffronDk+")"}}>Start Tracking — Free →</button>
        </div>
        <div className="flex gap-10 justify-center mt-12 flex-wrap fade-up-d4">
          {[{v:"80+",l:"Indian Foods"},{v:"28",l:"Nutrients"},{v:"ICMR-NIN",l:"Data Source"},{v:"6",l:"Diet Plans"}].map((b,i)=>(
            <div key={i} className="text-center"><div className="text-3xl font-bold" style={{fontFamily:"'Fraunces',serif",color:C.saffron}}>{b.v}</div><div className="text-xs font-medium" style={{color:C.sub}}>{b.l}</div></div>
          ))}
        </div>
      </section>

      <section className="px-[5%] pb-14 max-w-[1100px] mx-auto">
        <h2 className="text-3xl font-bold text-center mb-2" style={{fontFamily:"'Fraunces',serif"}}>Four Integrated Panels</h2>
        <p className="text-center mb-10" style={{color:C.sub}}>Each panel feeds insights into the others</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {icon:"🍱",title:"Calorie Calculator",desc:"Log Indian meals with bowls, katoris & pieces. 28 nutrients calculated instantly.",bg:C.saffronLt,col:C.saffron},
            {icon:"📊",title:"Body Profile",desc:"BMI, BMR, TDEE, personalized ICMR targets, weight tracking.",bg:C.tealLt,col:C.teal},
            {icon:"🎉",title:"Cheat Analyzer",desc:"Understand indulgence without guilt. Weekly balance & recovery plan.",bg:C.goldLt,col:C.gold},
            {icon:"📚",title:"Knowledge & Plans",desc:"12 India-specific articles + 6 personalized diet plan templates.",bg:"#F0EDFF",col:C.purple},
          ].map((p,i)=>(
            <Card key={i} className="cursor-pointer hover:shadow-lg" onClick={()=>setPage("dashboard")}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl mb-3.5" style={{background:p.bg}}>{p.icon}</div>
              <h3 className="text-lg font-bold mb-1.5" style={{fontFamily:"'Fraunces',serif",color:p.col}}>{p.title}</h3>
              <p className="text-sm leading-relaxed" style={{color:C.sub}}>{p.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-[5%] py-12 border-y" style={{background:C.card,borderColor:C.border}}>
        <div className="max-w-[900px] mx-auto text-center">
          <h2 className="text-2xl font-bold mb-3" style={{fontFamily:"'Fraunces',serif"}}>Every Indian Dish. Every Region.</h2>
          <div className="flex flex-wrap justify-center gap-1.5 mt-5">
            {["Roti & Chapati","Rice & Biryani","Dal & Pulses","Paneer Dishes","Idli & Dosa","Samosa & Kachori","Pani Puri","Poha & Upma","Chai & Coffee","Lassi & Chaas","Gulab Jamun","Kheer & Halwa","Butter Chicken","Tandoori","Pav Bhaji","Sprouts & Soy","Fruits","Ghee & Nuts","Makhana"].map((f,i)=>(
              <span key={i} className="inline-block px-3 py-1 rounded-full text-xs font-medium" style={{background:C.saffronLt,color:C.saffronDk}}>{f}</span>
            ))}
          </div>
        </div>
      </section>

      <footer className="px-[5%] py-8 text-center border-t" style={{borderColor:C.border}}>
        <div className="max-w-[700px] mx-auto mb-5 p-4 rounded-xl border" style={{background:"#FFF8E1",borderColor:"#FFE082"}}>
          <p className="text-xs" style={{color:C.sub}}>⚠️ NutriSetu provides estimated nutritional information for educational purposes only. Not a substitute for medical advice. Always consult a qualified healthcare professional.</p>
        </div>
        <p className="text-xs" style={{color:"#aaa"}}>© 2026 NutriSetu • Data: ICMR-NIN IFCT 2017, FSSAI, USDA FoodData Central</p>
      </footer>
    </div>
  );

  // ═══════════════════════════════════════
  // MAIN APP
  // ═══════════════════════════════════════
  const navItems = [
    {id:"dashboard",label:"Dashboard",icon:"📊"},
    {id:"meals",label:"Meal Tracker",icon:"🍱"},
    {id:"profile",label:"Body Profile",icon:"👤"},
    {id:"cheat",label:"Cheat Analyzer",icon:"🎉"},
    {id:"knowledge",label:"Knowledge",icon:"📚"},
    {id:"plans",label:"Diet Plans",icon:"📋"},
    {id:"analytics",label:"Analytics",icon:"📈"},
  ];

  const renderPage = () => {
    switch(page) {
      // ═══ DASHBOARD ═══
      case "dashboard": {
        const hr = new Date().getHours();
        const greeting = hr<12?"Morning":hr<17?"Afternoon":"Evening";
        return (
          <div className="fade-up">
            <div className="mb-5">
              <h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Good {greeting}{profile.name ? ", "+profile.name : ""} 👋</h2>
              <p className="text-sm mt-1" style={{color:C.sub}}>Your nutrition intelligence at a glance</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
              {[{l:"Calories",v:totals.cal,t:rda.cal,u:"kcal",c:C.saffron,i:"🔥"},{l:"Protein",v:totals.pro,t:rda.pro,u:"g",c:C.teal,i:"💪"},{l:"Carbs",v:totals.carb,t:rda.carb,u:"g",c:C.gold,i:"🌾"},{l:"Fat",v:totals.fat,t:rda.fat,u:"g",c:C.purple,i:"🫒"},{l:"Fiber",v:totals.fib,t:rda.fib,u:"g",c:C.green,i:"🌿"}].map((s,i)=>{
                const pct=Math.min(100,s.t>0?(s.v/s.t)*100:0);
                return (
                  <Card key={i} className="text-center" style={{padding:14}}>
                    <div className="text-xl mb-0.5">{s.i}</div>
                    <div className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif",color:s.c}}>{Math.round(s.v)}</div>
                    <div className="text-xs" style={{color:C.sub}}>{s.u} / {s.t}</div>
                    <div className="h-1 rounded-full overflow-hidden mt-2" style={{background:"#EEEEE6"}}><div className="h-full rounded-full" style={{width:pct+"%",background:s.c,transition:"width 0.5s"}}/></div>
                  </Card>
                );
              })}
            </div>

            <div className="grid md:grid-cols-[280px_1fr] gap-3.5 mb-5">
              <Card>
                <h3 className="text-sm font-semibold mb-2">Macro Split</h3>
                <ChartWrapper height={180}>{(R) => (
                  <R.ResponsiveContainer width="100%" height={180}>
                    <R.PieChart>
                      <R.Pie data={[{name:"Protein",v:totals.pro*4||1},{name:"Carbs",v:totals.carb*4||1},{name:"Fat",v:totals.fat*9||1}]} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="v" paddingAngle={3}>
                        <R.Cell fill={MC.pro}/><R.Cell fill={MC.carb}/><R.Cell fill={MC.fat}/>
                      </R.Pie>
                      <R.Tooltip formatter={v => Math.round(v)+" kcal"}/>
                      <R.Legend wrapperStyle={{fontSize:11}}/>
                    </R.PieChart>
                  </R.ResponsiveContainer>
                )}</ChartWrapper>
              </Card>
              <Card>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-semibold">Today&apos;s Meals</h3>
                  <button onClick={()=>setPage("meals")} className="px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style={{background:C.saffron}}>+ Log Meal</button>
                </div>
                {MEAL_SLOTS.slice(0,6).map(s=>{
                  const items=todayMeals[s.id]||[];
                  const cal=items.reduce((sum,it)=>sum+(it.food.n?.cal||0)*(it.quantity||1),0);
                  return (
                    <div key={s.id} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg mb-1" style={{background:items.length?C.tealLt:C.bg}}>
                      <span className="text-base">{s.icon}</span>
                      <div className="flex-1 min-w-0"><div className="text-sm font-medium">{s.name}</div><div className="text-xs truncate" style={{color:C.sub}}>{items.length?items.map(it=>it.food.name).join(", "):"Not logged"}</div></div>
                      <span className="text-sm font-bold" style={{color:items.length?C.saffron:"#ccc"}}>{Math.round(cal)}</span>
                    </div>
                  );
                })}
              </Card>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {[{l:"BMI",v:bmi.toFixed(1),s:bmiCategory(bmi).label,c:C.teal},{l:"TDEE",v:Math.round(tdee),s:"kcal/day",c:C.saffron},{l:"Water",v:"2.5L",s:"Target: 3.0L",c:"#4FC3F7"}].map((x,i)=>(
                <Card key={i} className="text-center" style={{padding:14}}>
                  <div className="text-xs" style={{color:C.sub}}>{x.l}</div>
                  <div className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif",color:x.c}}>{x.v}</div>
                  <div className="text-xs" style={{color:C.sub}}>{x.s}</div>
                </Card>
              ))}
            </div>

            <Card>
              <h3 className="text-sm font-semibold mb-3">Nutrient Adequacy</h3>
              <div className="grid md:grid-cols-2 gap-x-5">
                <NBar label="Calcium" val={totals.calcium} target={rda.calcium} color="#4FC3F7" unit="mg"/>
                <NBar label="Iron" val={totals.iron} target={rda.iron} color="#EF5350" unit="mg"/>
                <NBar label="Vitamin C" val={totals.vitC} target={rda.vitC} color="#FFA726" unit="mg"/>
                <NBar label="Sodium" val={totals.sod} target={rda.sod} color="#AB47BC" unit="mg"/>
              </div>
            </Card>
          </div>
        );
      }

      // ═══ MEAL TRACKER ═══
      case "meals": return (
        <div className="fade-up">
          <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Meal Tracker</h2><p className="text-sm mt-1" style={{color:C.sub}}>{new Date().toLocaleDateString("en-IN",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</p></div>
          <div className="flex flex-col gap-2.5">
            {MEAL_SLOTS.map(slot => {
              const items = todayMeals[slot.id] || [];
              const sc = items.reduce((s,it)=>s+(it.food.n?.cal||0)*(it.quantity||1),0);
              const sp = items.reduce((s,it)=>s+(it.food.n?.pro||0)*(it.quantity||1),0);
              const isOpen = openSlot === slot.id;
              return (
                <Card key={slot.id} style={{padding:0,overflow:"hidden"}}>
                  <div onClick={()=>setOpenSlot(isOpen?null:slot.id)} className="flex items-center gap-2.5 px-5 py-3 cursor-pointer" style={{background:isOpen?C.tealLt:"transparent",transition:"background 0.2s"}}>
                    <span className="text-2xl">{slot.icon}</span>
                    <div className="flex-1"><div className="font-semibold text-sm">{slot.name} <span className="text-xs font-normal" style={{color:C.sub}}>{slot.time}</span></div><div className="text-xs" style={{color:C.sub}}>{items.length ? items.length+" item"+(items.length>1?"s":"") : ""}</div></div>
                    <div className="text-right"><div className="font-bold text-base" style={{color:C.saffron}}>{Math.round(sc)} kcal</div><div className="text-xs" style={{color:C.teal}}>{sp.toFixed(1)}g protein</div></div>
                    <span className="text-sm" style={{color:C.sub,transform:isOpen?"rotate(180deg)":"",transition:"transform 0.2s",display:"inline-block"}}>▼</span>
                  </div>
                  {isOpen && (
                    <div className="px-5 pb-4 border-t" style={{borderColor:C.border}}>
                      {items.map((it,idx)=>(
                        <div key={idx} className="flex items-center gap-2 py-2 border-b" style={{borderColor:C.border}}>
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs" style={{background:it.food.veg?"#E8F5E9":"#FFEBEE"}}>{it.food.veg?"🟢":"🔴"}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium">{it.food.name}</div>
                            <div className="text-xs flex gap-1.5 flex-wrap" style={{color:C.sub}}>
                              {it.quantity}× {it.food.serving?.label}
                              <Tag>{it.food.src}</Tag>
                              <Tag bg={C.saffronLt} color={C.saffron}>{Math.round((it.food.conf||0.7)*100)}%</Tag>
                            </div>
                          </div>
                          <div className="text-xs text-right" style={{color:C.sub}}>
                            <div className="font-bold text-sm" style={{color:C.saffron}}>{Math.round((it.food.n?.cal||0)*it.quantity)} kcal</div>
                            P:{((it.food.n?.pro||0)*it.quantity).toFixed(1)} C:{((it.food.n?.carb||0)*it.quantity).toFixed(1)} F:{((it.food.n?.fat||0)*it.quantity).toFixed(1)}
                          </div>
                          <button onClick={()=>removeFood(slot.id,idx)} className="text-base cursor-pointer bg-transparent border-none" style={{color:C.red}}>✕</button>
                        </div>
                      ))}
                      <div className="mt-3">
                        <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} placeholder="Search... roti, dal, chai, biryani, idli, paneer, samosa..." className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none" style={{background:C.card,borderColor:C.border}} onFocus={e=>e.target.style.borderColor=C.saffron} onBlur={e=>e.target.style.borderColor=C.border}/>
                        {searchResults.length > 0 && (
                          <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border" style={{background:C.card,borderColor:C.border}}>
                            {searchResults.map(f=>(
                              <div key={f.id} onClick={()=>addFood(f,slot.id)} className="flex items-center gap-2 px-3 py-2.5 border-b cursor-pointer transition-colors" style={{borderColor:C.border}} onMouseOver={e=>e.currentTarget.style.background=C.saffronLt} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                                <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs" style={{background:f.veg?"#E8F5E9":"#FFEBEE"}}>{f.veg?"🟢":"🔴"}</div>
                                <div className="flex-1 min-w-0"><div className="text-sm font-medium">{f.name}</div><div className="text-xs" style={{color:C.sub}}>{f.serving?.label} • {f.cuisine} • {f.src}</div></div>
                                <div className="text-right"><div className="font-bold text-sm" style={{color:C.saffron}}>{f.n?.cal} kcal</div><div className="text-xs" style={{color:C.sub}}>P:{f.n?.pro}g C:{f.n?.carb}g F:{f.n?.fat}g</div></div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
          <Card className="mt-5" style={{background:"linear-gradient(135deg,"+C.saffronLt+","+C.tealLt+")"}}>
            <h3 className="text-lg font-bold mb-3" style={{fontFamily:"'Fraunces',serif"}}>Day Total</h3>
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
              {[{l:"Cal",v:totals.cal,u:"kcal",t:rda.cal},{l:"Protein",v:totals.pro,u:"g",t:rda.pro},{l:"Carbs",v:totals.carb,u:"g",t:rda.carb},{l:"Fat",v:totals.fat,u:"g",t:rda.fat},{l:"Fiber",v:totals.fib,u:"g",t:rda.fib},{l:"Ca",v:totals.calcium,u:"mg",t:rda.calcium},{l:"Iron",v:totals.iron,u:"mg",t:rda.iron}].map((n,i)=>(
                <div key={i} className="text-center p-2 rounded-lg" style={{background:"rgba(255,255,255,.7)"}}>
                  <div className="text-lg font-bold" style={{fontFamily:"'Fraunces',serif"}}>{Math.round(n.v)}</div>
                  <div className="text-xs" style={{color:C.sub}}>{n.u} {n.l}</div>
                  <div className="text-xs" style={{color:C.teal}}>{n.t>0?Math.round((n.v/n.t)*100):0}%</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      );

      // ═══ BODY PROFILE ═══
      case "profile": return (
        <div className="fade-up">
          <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Body & Nutrition Profile</h2><p className="text-sm mt-1" style={{color:C.sub}}>Your metrics, targets, and nutrition adequacy (ICMR-NIN)</p></div>
          <div className="grid md:grid-cols-2 gap-4 mb-5">
            <Card>
              <h3 className="text-sm font-semibold mb-3">Personal Information</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[{l:"Name",k:"name",t:"text"},{l:"Age",k:"age",t:"number",u:"yrs"},{l:"Sex",k:"sex",t:"select",o:["male","female"]},{l:"Height",k:"height",t:"number",u:"cm"},{l:"Weight",k:"weight",t:"number",u:"kg"},{l:"Activity",k:"activity",t:"select",o:["sedentary","light","moderate","active","very_active"]},{l:"Diet",k:"diet",t:"select",o:["vegetarian","eggetarian","non_vegetarian","vegan","jain"]},{l:"Goal",k:"goal",t:"select",o:["fat_loss","maintenance","muscle_gain","wellness"]}].map((f,i)=>(
                  <div key={i}>
                    <label className="text-xs block mb-1" style={{color:C.sub}}>{f.l}</label>
                    {f.t==="select" ? (
                      <select className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={{background:C.bg,borderColor:C.border}} value={profile[f.k]||""} onChange={e=>setProfile(p=>({...p,[f.k]:e.target.value}))}>{f.o.map(o=><option key={o} value={o}>{o.replace(/_/g," ")}</option>)}</select>
                    ) : f.t==="text" ? (
                      <input className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={{borderColor:C.border}} value={profile[f.k]||""} onChange={e=>setProfile(p=>({...p,[f.k]:e.target.value}))}/>
                    ) : (
                      <div className="flex items-center gap-1"><input className="w-full px-3 py-2 rounded-lg border text-sm outline-none" type="number" style={{borderColor:C.border}} value={profile[f.k]} onChange={e=>setProfile(p=>({...p,[f.k]:parseFloat(e.target.value)||0}))}/>{f.u && <span className="text-xs whitespace-nowrap" style={{color:C.sub}}>{f.u}</span>}</div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <h3 className="text-sm font-semibold mb-3">Computed Stats</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[{l:"BMI",v:bmi.toFixed(1),s:bmiCategory(bmi).label,c:C.teal},{l:"BMR",v:Math.round(bmr),s:"kcal/day",c:C.saffron},{l:"TDEE",v:Math.round(tdee),s:"kcal/day",c:C.gold},{l:"Protein",v:rda.pro+"g",s:"daily target",c:C.teal},{l:"Calories",v:rda.cal+"",s:"kcal target",c:C.saffron},{l:"Fiber",v:rda.fib+"g",s:"daily min",c:C.green}].map((s,i)=>(
                  <div key={i} className="text-center p-3 rounded-xl" style={{background:C.bg}}>
                    <div className="text-xs" style={{color:C.sub}}>{s.l}</div>
                    <div className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif",color:s.c}}>{s.v}</div>
                    <div className="text-xs" style={{color:C.sub}}>{s.s}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <Card className="mb-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold">Weight Trend</h3>
              <div className="flex gap-1.5"><input className="px-3 py-1.5 rounded-lg border text-sm outline-none w-20" type="number" placeholder="kg" value={newWt} onChange={e=>setNewWt(e.target.value)} style={{borderColor:C.border}}/><button className="px-4 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer" style={{background:C.saffron}} onClick={logWeight}>Log</button></div>
            </div>
            <ChartWrapper height={180}>{(R) => (
              <R.ResponsiveContainer width="100%" height={180}>
                <R.AreaChart data={weights}><R.CartesianGrid strokeDasharray="3 3" stroke="#eee"/><R.XAxis dataKey="date" tick={{fontSize:11}}/><R.YAxis domain={["auto","auto"]} tick={{fontSize:11}}/><R.Tooltip/><R.Area type="monotone" dataKey="w" stroke={C.teal} fill={C.tealLt} strokeWidth={2}/></R.AreaChart>
              </R.ResponsiveContainer>
            )}</ChartWrapper>
          </Card>
          <Card>
            <h3 className="text-sm font-semibold mb-3">Nutrient Adequacy</h3>
            <div className="grid md:grid-cols-2 gap-x-5">
              <NBar label="Calories" val={totals.cal} target={rda.cal} color={C.saffron} unit="kcal"/>
              <NBar label="Protein" val={totals.pro} target={rda.pro} color={C.teal}/>
              <NBar label="Calcium" val={totals.calcium} target={rda.calcium} color="#4FC3F7" unit="mg"/>
              <NBar label="Iron" val={totals.iron} target={rda.iron} color="#EF5350" unit="mg"/>
              <NBar label="Vitamin C" val={totals.vitC} target={rda.vitC} color="#FFA726" unit="mg"/>
              <NBar label="Fiber" val={totals.fib} target={rda.fib} color={C.green}/>
            </div>
            <div className="mt-4 p-3 rounded-lg border text-xs" style={{background:"#FFF8E1",borderColor:"#FFE082",color:C.sub}}>⚠️ Estimated intake patterns, not medical assessments. Consult a qualified healthcare professional for deficiencies or medical conditions.</div>
          </Card>
        </div>
      );

      // ═══ CHEAT ANALYZER ═══
      case "cheat": {
        const cheat = {items:["2 plates biryani","3 gulab jamun","1 sweet lassi","1 plate pav bhaji"],cal:1850,extra:850,sugar:48,sod:1200,satf:18};
        return (
          <div className="fade-up">
            <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Cheat Day Analyzer</h2><p className="text-sm mt-1" style={{color:C.sub}}>Understand indulgence without guilt</p></div>
            <Card className="mb-4" style={{background:"linear-gradient(135deg,#FFF3E0,#FFF8E1)"}}>
              <div className="flex items-center gap-3 mb-4"><span className="text-3xl">🎉</span><div><h3 className="text-lg font-bold" style={{fontFamily:"'Fraunces',serif"}}>Sample Cheat Meal</h3><p className="text-xs" style={{color:C.sub}}>Mark meals as cheat from the Meal Tracker</p></div></div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4">
                {[{i:"🔥",l:"Total",v:cheat.cal,u:"kcal"},{i:"📈",l:"Over Target",v:"+"+cheat.extra,u:"kcal"},{i:"🍬",l:"Sugar",v:cheat.sugar,u:"g"},{i:"🧂",l:"Sodium",v:cheat.sod,u:"mg"},{i:"🫒",l:"Sat Fat",v:cheat.satf,u:"g"}].map((s,i)=>(
                  <div key={i} className="text-center p-3 rounded-xl" style={{background:"rgba(255,255,255,.8)"}}>
                    <div className="text-lg">{s.i}</div>
                    <div className="text-xl font-bold" style={{fontFamily:"'Fraunces',serif",color:C.saffron}}>{s.v}</div>
                    <div className="text-xs" style={{color:C.sub}}>{s.u} • {s.l}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">{cheat.items.map((it,i)=><Tag key={i} bg="#FFECB3" color="#F57F17">{it}</Tag>)}</div>
            </Card>
            <Card className="mb-4">
              <h3 className="text-sm font-semibold mb-3">Weekly Calorie Balance</h3>
              <ChartWrapper height={180}>{(R) => (
                <R.ResponsiveContainer width="100%" height={180}>
                  <R.BarChart data={weekData}><R.CartesianGrid strokeDasharray="3 3" stroke="#eee"/><R.XAxis dataKey="day" tick={{fontSize:11}}/><R.YAxis tick={{fontSize:11}}/><R.Tooltip/><R.Bar dataKey="target" fill="#E8E5DE" radius={[4,4,0,0]}/><R.Bar dataKey="cal" fill={C.saffron} radius={[4,4,0,0]}/></R.BarChart>
                </R.ResponsiveContainer>
              )}</ChartWrapper>
            </Card>
            <Card style={{background:"#E8F5E9",borderColor:"#A5D6A7"}}>
              <h3 className="text-base font-bold mb-3" style={{fontFamily:"'Fraunces',serif",color:C.green}}>💚 Gentle Recovery Plan</h3>
              {["Return to regular meals — do not skip or starve","Increase water — extra sodium may cause temporary retention","Prioritize protein & fibre in next meals","Light walk — gentle movement, not punishment","Scale may show +0.5-1kg temporarily — water, not fat","Good sleep supports recovery","One cheat meal doesn't undo a week of progress"].map((r,i)=>(
                <div key={i} className="flex gap-2 p-2 rounded-lg mb-1 text-sm" style={{background:"rgba(255,255,255,.5)"}}><span>{["🍽️","💧","💪","🚶","⚖️","😴","🎯"][i]}</span><span>{r}</span></div>
              ))}
            </Card>
          </div>
        );
      }

      // ═══ KNOWLEDGE ═══
      case "knowledge":
        if (selArticle) {
          const a = ARTICLES.find(x=>x.id===selArticle);
          if (!a) return null;
          return (
            <div className="fade-up">
              <button onClick={()=>setSelArticle(null)} className="text-sm font-medium mb-4 cursor-pointer bg-transparent border-none" style={{color:C.teal}}>← Back</button>
              <Card>
                <div className="flex gap-3 items-center mb-4"><span className="text-4xl">{a.icon}</span><div><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>{a.title}</h2><div className="text-sm" style={{color:C.sub}}>{a.time} • {a.cat}</div></div></div>
                <p className="text-base leading-relaxed">{a.summary}</p>
                <div className="mt-6 p-3 rounded-lg text-xs" style={{background:C.tealLt,color:C.teal}}>Sources: ICMR-NIN Dietary Guidelines (2020), IFCT 2017, FSSAI. Educational only.</div>
              </Card>
            </div>
          );
        }
        return (
          <div className="fade-up">
            <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Knowledge Centre</h2><p className="text-sm mt-1" style={{color:C.sub}}>Science-based, India-specific nutrition education</p></div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ARTICLES.map(a=>(
                <Card key={a.id} className="cursor-pointer hover:shadow-md" onClick={()=>setSelArticle(a.id)}>
                  <div className="flex items-center gap-2 mb-2"><span className="text-2xl">{a.icon}</span><div><h3 className="text-sm font-semibold">{a.title}</h3><div className="text-xs" style={{color:C.sub}}>{a.time} • {a.cat}</div></div></div>
                  <p className="text-xs leading-relaxed line-clamp-3" style={{color:C.sub}}>{a.summary}</p>
                </Card>
              ))}
            </div>
          </div>
        );

      // ═══ DIET PLANS ═══
      case "plans":
        if (selPlan) {
          const p = PLANS[selPlan];
          if (!p) return null;
          return (
            <div className="fade-up">
              <button onClick={()=>setSelPlan(null)} className="text-sm font-medium mb-4 cursor-pointer bg-transparent border-none" style={{color:C.teal}}>← Back</button>
              <Card className="mb-4">
                <h2 className="text-2xl font-bold mb-1" style={{fontFamily:"'Fraunces',serif"}}>{p.name}</h2>
                <p className="text-sm mb-5" style={{color:C.sub}}>{p.desc}</p>
                <div className="grid grid-cols-4 gap-3 mb-6">
                  {[{l:"Calories",v:p.cal,u:"kcal",c:C.saffron},{l:"Protein",v:p.pro+"g",c:C.teal},{l:"Carbs",v:p.carb+"g",c:C.gold},{l:"Fat",v:p.fat+"g",c:C.purple}].map((x,i)=>(
                    <div key={i} className="text-center p-3 rounded-xl" style={{background:C.bg}}><div className="text-xl font-bold" style={{fontFamily:"'Fraunces',serif",color:x.c}}>{x.v}</div><div className="text-xs" style={{color:C.sub}}>{x.l}</div></div>
                  ))}
                </div>
                {p.meals.map((m,i)=>(
                  <div key={i} className="flex gap-3 py-2.5" style={{borderBottom:i<p.meals.length-1 ? "1px solid "+C.border : "none"}}>
                    <div className="w-20 text-xs font-semibold" style={{color:C.teal}}>{m.slot}</div>
                    <div className="flex-1 text-sm">{m.items}</div>
                  </div>
                ))}
              </Card>
              <Card style={{background:"#FFF8E1",borderColor:"#FFE082"}}><p className="text-xs" style={{color:C.sub}}>⚠️ General suggestion, not clinical prescription. Consult a dietitian for medical conditions.</p></Card>
            </div>
          );
        }
        return (
          <div className="fade-up">
            <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Diet Plans</h2><p className="text-sm mt-1" style={{color:C.sub}}>Indian diet plans for your goals</p></div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(PLANS).map(([k,p])=>(
                <Card key={k} className="cursor-pointer hover:shadow-md" onClick={()=>setSelPlan(k)}>
                  <h3 className="text-base font-bold mb-1" style={{fontFamily:"'Fraunces',serif",color:C.saffron}}>{p.name}</h3>
                  <p className="text-xs mb-3" style={{color:C.sub}}>{p.desc}</p>
                  <div className="flex gap-1.5"><Tag bg={C.saffronLt} color={C.saffron}>{p.cal} kcal</Tag><Tag>P: {p.pro}g</Tag></div>
                </Card>
              ))}
            </div>
          </div>
        );

      // ═══ ANALYTICS ═══
      case "analytics": return (
        <div className="fade-up">
          <div className="mb-5"><h2 className="text-2xl font-bold" style={{fontFamily:"'Fraunces',serif"}}>Analytics</h2><p className="text-sm mt-1" style={{color:C.sub}}>Track trends and progress</p></div>
          <div className="grid md:grid-cols-2 gap-4 mb-5">
            <Card>
              <h3 className="text-sm font-semibold mb-3">7-Day Calorie Trend</h3>
              <ChartWrapper height={180}>{(R) => (
                <R.ResponsiveContainer width="100%" height={180}>
                  <R.AreaChart data={weekData}><R.CartesianGrid strokeDasharray="3 3" stroke="#eee"/><R.XAxis dataKey="day" tick={{fontSize:11}}/><R.YAxis tick={{fontSize:11}}/><R.Tooltip/><R.Area type="monotone" dataKey="cal" stroke={C.saffron} fill={C.saffronLt} strokeWidth={2}/></R.AreaChart>
                </R.ResponsiveContainer>
              )}</ChartWrapper>
            </Card>
            <Card>
              <h3 className="text-sm font-semibold mb-3">Nutrient Radar</h3>
              <ChartWrapper height={180}>{(R) => (
                <R.ResponsiveContainer width="100%" height={180}>
                  <R.RadarChart data={[{n:"Protein",v:Math.min(100,(totals.pro/rda.pro)*100)||35},{n:"Ca",v:Math.min(100,(totals.calcium/rda.calcium)*100)||28},{n:"Iron",v:Math.min(100,(totals.iron/rda.iron)*100)||45},{n:"Fiber",v:Math.min(100,(totals.fib/rda.fib)*100)||38},{n:"Vit C",v:Math.min(100,(totals.vitC/rda.vitC)*100)||50},{n:"Cal",v:Math.min(100,(totals.cal/rda.cal)*100)||42}]}>
                    <R.PolarGrid stroke="#ddd"/><R.PolarAngleAxis dataKey="n" tick={{fontSize:11}}/><R.PolarRadiusAxis angle={90} domain={[0,100]} tick={{fontSize:9}}/>
                    <R.Radar name="Intake" dataKey="v" stroke={C.teal} fill={C.teal} fillOpacity={0.25}/><R.Legend wrapperStyle={{fontSize:11}}/>
                  </R.RadarChart>
                </R.ResponsiveContainer>
              )}</ChartWrapper>
            </Card>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[{i:"🏠",l:"Homemade %",v:"78%",s:"Last 7 days",c:C.green},{i:"🎉",l:"Cheat Meals",v:"2",s:"This week",c:C.gold},{i:"🍌",l:"Most Logged",v:"Roti",s:"14 times",c:C.saffron},{i:"💪",l:"Protein Met",v:"72%",s:"of days",c:C.teal}].map((x,i)=>(
              <Card key={i} className="text-center" style={{padding:16}}>
                <span className="text-2xl">{x.i}</span>
                <div className="text-2xl font-bold mt-1.5" style={{fontFamily:"'Fraunces',serif",color:x.c}}>{x.v}</div>
                <div className="text-xs font-medium">{x.l}</div>
                <div className="text-xs" style={{color:C.sub}}>{x.s}</div>
              </Card>
            ))}
          </div>
        </div>
      );

      default: return null;
    }
  };

  // ─── App Shell ───
  return (
    <div className="min-h-screen flex" style={{background:C.bg,fontFamily:"'Outfit',sans-serif"}}>
      {toast && <div className="fixed bottom-5 right-5 px-5 py-3 rounded-xl text-sm font-medium z-50 shadow-lg fade-up" style={{background:"#E8F5E9",color:C.green}}>✓ {toast}</div>}

      <aside className="w-52 bg-white border-r flex flex-col sticky top-0 h-screen" style={{borderColor:C.border,flexShrink:0}}>
        <div className="flex items-center gap-2 px-4 py-4 border-b" style={{borderColor:C.border}}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm" style={{background:"linear-gradient(135deg,"+C.saffron+","+C.gold+")"}}>🍱</div>
          <span className="text-base font-bold" style={{fontFamily:"'Fraunces',serif"}}>NutriSetu</span>
        </div>
        <nav className="flex-1 p-2">
          {navItems.map(n=>(
            <div key={n.id} onClick={()=>{setPage(n.id);setSelArticle(null);setSelPlan(null);}} className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer text-sm font-medium mb-0.5" style={{background:page===n.id?C.saffronLt:"transparent",color:page===n.id?C.saffron:C.sub,fontWeight:page===n.id?600:500,transition:"all 0.15s"}}>
              <span className="text-base">{n.icon}</span><span>{n.label}</span>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t text-xs" style={{borderColor:C.border,color:C.sub}}>
          <div className="flex items-center gap-1.5 mb-2"><div className="w-2 h-2 rounded-full" style={{background:"#FFA726"}}/> Guest Mode</div>
          <div className="mb-2">Data: ICMR-NIN IFCT 2017</div>
          <button onClick={()=>setPage("landing")} className="w-full py-1.5 rounded-lg border text-xs cursor-pointer" style={{background:C.bg,borderColor:C.border,color:C.sub}}>← Back to Home</button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-7 max-w-[960px] min-w-0">
        <div className="flex justify-between items-center mb-5">
          <div className="text-xs" style={{color:C.sub}}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
          <div className="flex items-center gap-2">
            <Tag>{(profile.diet||"vegetarian").replace(/_/g," ")} • {(profile.goal||"maintenance").replace(/_/g," ")}</Tag>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{background:C.saffron}}>{profile.name?profile.name[0].toUpperCase():"G"}</div>
          </div>
        </div>
        {renderPage()}
      </main>
    </div>
  );
}
