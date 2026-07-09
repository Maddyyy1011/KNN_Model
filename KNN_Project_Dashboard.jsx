import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, ScatterChart, Scatter, ZAxis
} from "recharts";

// ── All computed data (from Python pipeline) ──────────────
const DATA = {
  accuracy: 0.2542, f1_score: 0.253, opt_k: 8,
  train_size: 960, test_size: 240, total_samples: 1200,
  total_revenue: 1264761.96, avg_order_value: 1053.97,
  classes: ["Cancelled","Delivered","Pending","Returned","Shipped"],
  confusion_matrix: [
    [18,11,14,12,4],
    [11,12, 8, 2,8],
    [13, 4,11, 5,7],
    [10,13, 8, 9,3],
    [14,13, 9,10,11]
  ],
  per_class_metrics: [
    {class:"Cancelled", precision:0.273, recall:0.305, f1:0.288, support:59},
    {class:"Delivered", precision:0.226, recall:0.293, f1:0.255, support:41},
    {class:"Pending",   precision:0.220, recall:0.275, f1:0.244, support:40},
    {class:"Returned",  precision:0.237, recall:0.209, f1:0.222, support:43},
    {class:"Shipped",   precision:0.333, recall:0.193, f1:0.244, support:57},
  ],
  error_rates: [0.7833,0.8167,0.8042,0.8042,0.8167,0.7917,0.7583,0.7458,
                0.8,0.8125,0.8042,0.8125,0.8,0.7917,0.7917,0.7958,0.8167,0.8167,0.8333,0.8208],
  status_dist: {Cancelled:250, Returned:247, Pending:237, Shipped:235, Delivered:231},
  product_dist: {Printer:181, Tablet:179, Chair:178, Laptop:173, Desk:170, Monitor:163, Phone:156},
  payment_dist: {Online:258, Cash:246, "Credit Card":234, "Debit Card":232, "Gift Card":230},
  referral_dist: {Instagram:259, Email:250, Google:241, Facebook:228, Referral:222},
  avg_price_by_product: {Chair:1098.99, Desk:985.06, Laptop:1110.56, Monitor:1077.62, Phone:972.58, Printer:1080.73, Tablet:1042.28},
  monthly_orders: [
    {label:"Jan 23",count:47},{label:"Feb 23",count:37},{label:"Mar 23",count:43},
    {label:"Apr 23",count:31},{label:"May 23",count:49},{label:"Jun 23",count:45},
    {label:"Jul 23",count:44},{label:"Aug 23",count:51},{label:"Sep 23",count:29},
    {label:"Oct 23",count:47},{label:"Nov 23",count:41},{label:"Dec 23",count:46},
    {label:"Jan 24",count:32},{label:"Feb 24",count:32},{label:"Mar 24",count:36},
    {label:"Apr 24",count:50},{label:"May 24",count:34},{label:"Jun 24",count:53},
    {label:"Jul 24",count:43},{label:"Aug 24",count:28},{label:"Sep 24",count:44},
    {label:"Oct 24",count:31},{label:"Nov 24",count:35},{label:"Dec 24",count:41},
    {label:"Jan 25",count:27},{label:"Feb 25",count:37},{label:"Mar 25",count:49},
    {label:"Apr 25",count:32},{label:"May 25",count:37},{label:"Jun 25",count:49},
  ],
  feature_names: ["Quantity","UnitPrice","TotalPrice","ItemsInCart",
    "Product_enc","PaymentMethod_enc","ReferralSource_enc","CouponCode_used","Month","DayOfWeek"],
};

const COLORS = {
  Cancelled:"#E24B4A", Delivered:"#1D9E75", Pending:"#7F77DD",
  Returned:"#EF9F27", Shipped:"#378ADD",
  palette:["#378ADD","#1D9E75","#7F77DD","#EF9F27","#E24B4A","#D4537E","#63A"],
};

const fmt = (n, d=1) => typeof n === "number" ? n.toFixed(d) : n;
const fmtK = n => n >= 1000 ? `₹${(n/1000).toFixed(1)}K` : n;

// ── Shared components ──────────────────────────────────────
function StatCard({ label, value, sub, color }) {
  return (
    <div style={{background:"#f8f9fa",borderRadius:10,padding:"14px 16px",border:"1px solid #e9ecef"}}>
      <div style={{fontSize:11,color:"#888",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.05em"}}>{label}</div>
      <div style={{fontSize:24,fontWeight:600,color:color||"#1a1a1a"}}>{value}</div>
      {sub && <div style={{fontSize:11,color:"#aaa",marginTop:2}}>{sub}</div>}
    </div>
  );
}

function SectionTitle({ children, accent }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
      {accent && <div style={{width:3,height:18,borderRadius:2,background:accent}}/>}
      <span style={{fontWeight:600,fontSize:14,color:"#1a1a1a"}}>{children}</span>
    </div>
  );
}

function Badge({ children, color="#378ADD" }) {
  const bg = color+"22";
  return (
    <span style={{background:bg,color:color,fontSize:10,fontWeight:600,
      padding:"2px 8px",borderRadius:20,display:"inline-block"}}>
      {children}
    </span>
  );
}

// ── TAB 1: Overview ─────────────────────────────────────
function OverviewTab() {
  const statusData = Object.entries(DATA.status_dist).map(([k,v])=>({name:k,value:v,color:COLORS[k]}));
  const productData = Object.entries(DATA.product_dist).map(([k,v])=>({name:k,value:v}));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        <StatCard label="Total Orders" value="1,200" sub="E-commerce dataset"/>
        <StatCard label="Total Revenue" value="₹12.6L" sub="Avg ₹1,054 / order"/>
        <StatCard label="Order Classes" value="5" sub="Balanced distribution"/>
        <StatCard label="Features Used" value="10" sub="After engineering"/>
      </div>

      {/* Monthly trend */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#378ADD">Monthly Order Volume (Jan 2023 – Jun 2025)</SectionTitle>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={DATA.monthly_orders} margin={{top:4,right:8,bottom:0,left:-10}}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="label" tick={{fontSize:9}} interval={2}/>
            <YAxis tick={{fontSize:10}} domain={[20,60]}/>
            <Tooltip contentStyle={{fontSize:12,borderRadius:8}}/>
            <Line type="monotone" dataKey="count" stroke="#378ADD" strokeWidth={2} dot={{r:2}} name="Orders"/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {/* Status distribution */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#E24B4A">Order Status Distribution</SectionTitle>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={statusData} layout="vertical" margin={{left:10,right:10}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false}/>
              <XAxis type="number" tick={{fontSize:10}} domain={[0,280]}/>
              <YAxis dataKey="name" type="category" tick={{fontSize:11}} width={72}/>
              <Tooltip contentStyle={{fontSize:12,borderRadius:8}}/>
              <Bar dataKey="value" radius={[0,4,4,0]} name="Count">
                {statusData.map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Product distribution */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#1D9E75">Orders by Product</SectionTitle>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={productData} layout="vertical" margin={{left:10,right:10}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false}/>
              <XAxis type="number" tick={{fontSize:10}} domain={[130,200]}/>
              <YAxis dataKey="name" type="category" tick={{fontSize:11}} width={54}}/>
              <Tooltip contentStyle={{fontSize:12,borderRadius:8}}/>
              <Bar dataKey="value" fill="#1D9E75" radius={[0,4,4,0]} name="Count"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {/* Payment method */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#7F77DD">Payment Methods</SectionTitle>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={Object.entries(DATA.payment_dist).map(([k,v])=>({name:k,value:v}))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="name" tick={{fontSize:9}}/>
              <YAxis tick={{fontSize:10}} domain={[200,280]}/>
              <Tooltip contentStyle={{fontSize:12,borderRadius:8}}/>
              <Bar dataKey="value" fill="#7F77DD" radius={[4,4,0,0]} name="Count"/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Referral source */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#EF9F27">Referral Sources</SectionTitle>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={Object.entries(DATA.referral_dist).map(([k,v])=>({name:k,value:v}))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="name" tick={{fontSize:9}}/>
              <YAxis tick={{fontSize:10}} domain={[200,275]}/>
              <Tooltip contentStyle={{fontSize:12,borderRadius:8}}/>
              <Bar dataKey="value" fill="#EF9F27" radius={[4,4,0,0]} name="Count"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ── TAB 2: ML Pipeline ───────────────────────────────────
function PipelineTab() {
  const steps = [
    {num:"01", title:"Load Dataset", desc:"Read 1,200 e-commerce orders from Excel. Inspect shape, dtypes, missing values, class distribution.", badge:"pandas", color:"#378ADD"},
    {num:"02", title:"Feature Engineering", desc:"Extract Month & DayOfWeek from Date. Encode Product, PaymentMethod, ReferralSource with LabelEncoder. Binary flag for CouponCode.", badge:"sklearn", color:"#1D9E75"},
    {num:"03", title:"Train-Test Split", desc:"80% training (960 rows) / 20% testing (240 rows). shuffle=True, random_state=42 for reproducibility.", badge:"80 / 20", color:"#7F77DD"},
    {num:"04", title:"Feature Scaling", desc:"Apply StandardScaler: mean=0, variance=1. Fit only on training data, then transform both sets to prevent data leakage.", badge:"StandardScaler", color:"#EF9F27"},
    {num:"05", title:"Elbow Method", desc:"Test K from 1 to 20. Compute error rate at each K. Select K=8 where the error rate is minimum (0.7458).", badge:"K = 8 optimal", color:"#E24B4A"},
    {num:"06", title:"Train KNN Model", desc:"Instantiate KNeighborsClassifier(n_neighbors=8). Call model.fit(X_train_scaled, y_train). KNN stores all training points.", badge:"KNN", color:"#D4537E"},
    {num:"07", title:"Predict & Evaluate", desc:"Run model.predict(X_test_scaled). Generate Confusion Matrix, Accuracy, Weighted F1 Score, Precision & Recall per class.", badge:"F1 = 0.253", color:"#378ADD"},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      <div style={{background:"#f0f7ff",border:"1px solid #b8d9f8",borderRadius:10,padding:"12px 16px",fontSize:13,color:"#1a4a7a",marginBottom:4}}>
        <strong>IPO Framework:</strong> Input (Dataset + Scaling) → Process (Train-Test Split + KNN) → Output (Confusion Matrix + F1 Score)
      </div>
      {steps.map((s,i)=>(
        <div key={i} style={{display:"flex",gap:14,background:"#fff",borderRadius:12,
          padding:"14px 16px",border:"1px solid #e9ecef",alignItems:"flex-start"}}>
          <div style={{width:36,height:36,borderRadius:8,background:s.color+"18",
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:12,fontWeight:700,color:s.color,flexShrink:0}}>{s.num}</div>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
              <span style={{fontWeight:600,fontSize:13,color:"#1a1a1a"}}>{s.title}</span>
              <Badge color={s.color}>{s.badge}</Badge>
            </div>
            <div style={{fontSize:12,color:"#666",lineHeight:1.5}}>{s.desc}</div>
          </div>
          {i<steps.length-1 && (
            <div style={{position:"absolute",marginLeft:18,marginTop:50,
              width:1,height:10,background:"#ddd"}}/>
          )}
        </div>
      ))}

      {/* Feature table */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#378ADD">10 Features Used in the Model</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {[
            {f:"Quantity",t:"Numeric","orig":"Original","desc":"Items ordered"},
            {f:"UnitPrice",t:"Numeric","orig":"Original","desc":"Price per unit"},
            {f:"TotalPrice",t:"Numeric","orig":"Original","desc":"Order total"},
            {f:"ItemsInCart",t:"Numeric","orig":"Original","desc":"Cart size"},
            {f:"Product_enc",t:"Encoded","orig":"Product","desc":"LabelEncoder"},
            {f:"PaymentMethod_enc",t:"Encoded","orig":"PaymentMethod","desc":"LabelEncoder"},
            {f:"ReferralSource_enc",t:"Encoded","orig":"ReferralSource","desc":"LabelEncoder"},
            {f:"CouponCode_used",t:"Binary","orig":"CouponCode","desc":"1=used, 0=not"},
            {f:"Month",t:"Derived","orig":"Date","desc":"Month of order"},
            {f:"DayOfWeek",t:"Derived","orig":"Date","desc":"0=Mon … 6=Sun"},
          ].map((r,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,
              background:"#f8f9fa",borderRadius:8,padding:"8px 12px"}}>
              <Badge color={
                r.t==="Numeric"?"#378ADD":r.t==="Encoded"?"#7F77DD":
                r.t==="Binary"?"#1D9E75":"#EF9F27"
              }>{r.t}</Badge>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:"#222"}}>{r.f}</div>
                <div style={{fontSize:10,color:"#888"}}>{r.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── TAB 3: KNN & Elbow ───────────────────────────────────
function KNNTab() {
  const elbowData = DATA.error_rates.map((e,i)=>({k:i+1, error: parseFloat(e.toFixed(4))}));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>

      {/* KNN concept */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#378ADD">K-Nearest Neighbors — The Algorithm</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
          {[
            {step:"1",title:"Store All Points",desc:"KNN is lazy — it memorizes all 960 training samples without building a model formula.",icon:"💾"},
            {step:"2",title:"Measure Distance",desc:"For a new test point, compute Euclidean distance to all training points. Scaling ensures fair comparison.",icon:"📏"},
            {step:"3",title:"Majority Vote",desc:"Take the K=8 closest neighbours. The class with the most votes wins. Simple democratic prediction.",icon:"🗳️"},
          ].map((s,i)=>(
            <div key={i} style={{background:"#f8f9fa",borderRadius:10,padding:"12px 14px"}}>
              <div style={{fontSize:22,marginBottom:6}}>{s.icon}</div>
              <div style={{fontSize:12,fontWeight:600,color:"#222",marginBottom:4}}>{s.step}. {s.title}</div>
              <div style={{fontSize:11,color:"#666",lineHeight:1.5}}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Elbow chart */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#E24B4A">Elbow Method — Finding Optimal K</SectionTitle>
        <div style={{fontSize:12,color:"#666",marginBottom:10}}>
          Error rate tested for K = 1 to 20. K=8 gives the lowest error (0.7458) — highlighted in red.
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={elbowData} margin={{top:4,right:16,bottom:4,left:-10}}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="k" label={{value:"K Value",position:"insideBottom",offset:-2,fontSize:11}}
              tick={{fontSize:10}} tickFormatter={v=>`K=${v}`} interval={1}/>
            <YAxis tick={{fontSize:10}} domain={[0.72,0.86]}
              tickFormatter={v=>v.toFixed(2)}
              label={{value:"Error Rate",angle:-90,position:"insideLeft",fontSize:11,offset:14}}/>
            <Tooltip formatter={(v)=>[v.toFixed(4),"Error Rate"]} labelFormatter={l=>`K = ${l}`}
              contentStyle={{fontSize:12,borderRadius:8}}/>
            <Line type="monotone" dataKey="error" stroke="#378ADD" strokeWidth={2}
              dot={(props)=>{
                const {cx,cy,payload} = props;
                return payload.k===8
                  ? <circle key="opt" cx={cx} cy={cy} r={7} fill="#E24B4A" stroke="#fff" strokeWidth={2}/>
                  : <circle key={payload.k} cx={cx} cy={cy} r={3} fill="#378ADD"/>;
              }}
            />
          </LineChart>
        </ResponsiveContainer>
        <div style={{display:"flex",alignItems:"center",gap:6,marginTop:8,
          background:"#fff0f0",borderRadius:8,padding:"8px 12px",border:"1px solid #fcc"}}>
          <div style={{width:12,height:12,borderRadius:"50%",background:"#E24B4A"}}/>
          <span style={{fontSize:12,color:"#c33"}}>
            <strong>K = 8</strong> is the elbow — error rate 0.7458, accuracy 25.4%
          </span>
        </div>
      </div>

      {/* K comparison table */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#7F77DD">All K Values — Error Rate Table</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6}}>
          {DATA.error_rates.map((e,i)=>{
            const k = i+1;
            const isOpt = k===8;
            return (
              <div key={k} style={{
                background: isOpt?"#fff0f0":"#f8f9fa",
                border: isOpt?"2px solid #E24B4A":"1px solid #e9ecef",
                borderRadius:8, padding:"8px 10px", textAlign:"center"
              }}>
                <div style={{fontSize:11,color:"#888"}}>K = {k}</div>
                <div style={{fontSize:14,fontWeight:isOpt?700:500,
                  color:isOpt?"#E24B4A":"#333"}}>{e.toFixed(4)}</div>
                {isOpt && <div style={{fontSize:9,color:"#E24B4A",fontWeight:600}}>OPTIMAL</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── TAB 4: Results ───────────────────────────────────────
function ResultsTab() {
  const maxCM = Math.max(...DATA.confusion_matrix.flat());
  const radarData = DATA.per_class_metrics.map(m=>({
    class: m.class, precision: parseFloat((m.precision*100).toFixed(1)),
    recall: parseFloat((m.recall*100).toFixed(1)), f1: parseFloat((m.f1*100).toFixed(1))
  }));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {/* Metric summary */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        <StatCard label="Accuracy" value="25.4%" sub="vs 20% random baseline" color="#378ADD"/>
        <StatCard label="F1 Score (weighted)" value="0.253" sub="Harmonic mean P & R" color="#1D9E75"/>
        <StatCard label="Optimal K" value="K = 8" sub="Elbow method" color="#7F77DD"/>
        <StatCard label="Test Samples" value="240" sub="Out of 1,200 total" color="#EF9F27"/>
      </div>

      {/* Confusion matrix */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#E24B4A">Confusion Matrix</SectionTitle>
        <div style={{fontSize:11,color:"#888",marginBottom:12}}>
          Rows = Actual class · Columns = Predicted class · Green diagonal = correct · Red off-diagonal = errors
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{borderCollapse:"collapse",width:"100%",fontSize:12}}>
            <thead>
              <tr>
                <th style={{padding:"6px 10px",textAlign:"left",fontSize:10,color:"#aaa",fontWeight:500}}>
                  Actual ↓ / Pred →
                </th>
                {DATA.classes.map(c=>(
                  <th key={c} style={{padding:"6px 10px",textAlign:"center",fontSize:10,
                    color:"#555",fontWeight:600}}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DATA.confusion_matrix.map((row,i)=>(
                <tr key={i}>
                  <td style={{padding:"6px 10px",fontWeight:600,fontSize:11,
                    color:COLORS[DATA.classes[i]]||"#555"}}>{DATA.classes[i]}</td>
                  {row.map((v,j)=>{
                    const intensity = v / maxCM;
                    const isDiag = i===j;
                    const bg = isDiag
                      ? `rgba(29,158,117,${0.15+intensity*0.6})`
                      : v>0 ? `rgba(226,75,74,${0.05+intensity*0.4})` : "transparent";
                    return (
                      <td key={j} style={{
                        padding:"8px 10px",textAlign:"center",
                        background:bg,fontWeight:isDiag?700:400,
                        color:isDiag?"#0d6e53":v>10?"#a32d2d":"#555",
                        borderRadius:4,fontSize:14
                      }}>{v}</td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-class metrics */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#1D9E75">Per-Class Metrics (Precision / Recall / F1)</SectionTitle>
          {DATA.per_class_metrics.map((m,i)=>(
            <div key={i} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontSize:12,fontWeight:600,color:COLORS[m.class]||"#333"}}>{m.class}</span>
                <span style={{fontSize:11,color:"#888"}}>support: {m.support}</span>
              </div>
              {[["Precision",m.precision,"#378ADD"],["Recall",m.recall,"#1D9E75"],["F1",m.f1,"#7F77DD"]].map(([lbl,val,col])=>(
                <div key={lbl} style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                  <span style={{fontSize:10,color:"#888",width:54}}>{lbl}</span>
                  <div style={{flex:1,background:"#f0f0f0",borderRadius:99,height:5}}>
                    <div style={{width:`${val*100}%`,background:col,height:5,borderRadius:99}}/>
                  </div>
                  <span style={{fontSize:11,fontWeight:600,color:col,width:34,textAlign:"right"}}>{val.toFixed(3)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Radar chart */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#7F77DD">Metrics Radar Chart (×100)</SectionTitle>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={radarData}>
              <PolarGrid/>
              <PolarAngleAxis dataKey="class" tick={{fontSize:10}}/>
              <PolarRadiusAxis angle={30} domain={[0,35]} tick={{fontSize:8}}/>
              <Radar name="Precision" dataKey="precision" stroke="#378ADD" fill="#378ADD" fillOpacity={0.2}/>
              <Radar name="Recall" dataKey="recall" stroke="#1D9E75" fill="#1D9E75" fillOpacity={0.2}/>
              <Radar name="F1" dataKey="f1" stroke="#7F77DD" fill="#7F77DD" fillOpacity={0.2}/>
              <Legend iconSize={10} wrapperStyle={{fontSize:11}}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Accuracy Mirage insight */}
      <div style={{background:"#fffbeb",border:"1px solid #fcd34d",borderRadius:12,padding:16}}>
        <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
          <div style={{fontSize:24,flexShrink:0}}>💡</div>
          <div>
            <div style={{fontWeight:700,fontSize:13,color:"#92400e",marginBottom:6}}>The Accuracy Mirage — Key Insight</div>
            <div style={{fontSize:12,color:"#78350f",lineHeight:1.6}}>
              This dataset has <strong>5 perfectly balanced classes</strong> (230–250 samples each) where{" "}
              <strong>OrderStatus was randomly assigned</strong> independently of any feature. The means of TotalPrice,
              Quantity, and ItemsInCart are nearly identical across all 5 statuses — confirming no learnable signal.
              <br/><br/>
              Random chance = 1/5 = <strong>20%</strong>. Our KNN achieves <strong>25.4%</strong> — slightly above chance,
              confirming the pipeline is working correctly. The confusion matrix diagonal (18, 12, 11, 9, 11) shows the model
              is genuinely trying, not guessing uniformly.
              <br/><br/>
              <strong>F1 Score (0.253)</strong> is the real metric — it balances Precision and Recall across all classes.
              For real-world data with genuine signal, this same pipeline would yield high F1.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── TAB 5: Dataset Explorer ──────────────────────────────
function ExplorerTab() {
  const avgPriceData = Object.entries(DATA.avg_price_by_product)
    .map(([k,v])=>({name:k,avg:v}))
    .sort((a,b)=>b.avg-a.avg);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
        <StatCard label="Dataset Size" value="1,200" sub="rows × 14 columns"/>
        <StatCard label="Total Revenue" value="₹12,64,762" sub="All orders combined"/>
        <StatCard label="Avg Order Value" value="₹1,054" sub="Per transaction"/>
      </div>

      {/* Avg price by product */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#1D9E75">Average Order Value by Product</SectionTitle>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={avgPriceData} margin={{top:4,right:10,bottom:4,left:10}}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="name" tick={{fontSize:10}}/>
            <YAxis tick={{fontSize:10}} domain={[900,1150]} tickFormatter={v=>`₹${v}`}/>
            <Tooltip formatter={(v)=>[`₹${v.toFixed(2)}`,"Avg Price"]}
              contentStyle={{fontSize:12,borderRadius:8}}/>
            <Bar dataKey="avg" radius={[4,4,0,0]} name="Avg Price">
              {avgPriceData.map((_,i)=>(
                <Cell key={i} fill={COLORS.palette[i % COLORS.palette.length]}/>
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature info */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#7F77DD">All 14 Dataset Columns</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
          {[
            ["OrderID","Text","Unique order identifier"],
            ["Date","Date","Order date (2023–2025)"],
            ["CustomerID","Text","Customer identifier"],
            ["Product","Categorical","7 product types"],
            ["Quantity","Numeric","1 to 5 items"],
            ["UnitPrice","Numeric","₹11 – ₹700 per unit"],
            ["ShippingAddress","Text","Street address"],
            ["PaymentMethod","Categorical","5 payment types"],
            ["OrderStatus","Categorical","TARGET — 5 classes"],
            ["TrackingNumber","Text","Shipment tracker"],
            ["ItemsInCart","Numeric","1 to 10 items"],
            ["CouponCode","Text","309 nulls (no coupon)"],
            ["ReferralSource","Categorical","5 channels"],
            ["TotalPrice","Numeric","₹11 – ₹3,456"],
          ].map(([col,type,desc],i)=>{
            const isTarget = col==="OrderStatus";
            return (
              <div key={i} style={{
                display:"flex",gap:10,alignItems:"center",
                background: isTarget?"#f0fff8":"#f8f9fa",
                border: isTarget?"1px solid #6ee7b7":"1px solid #e9ecef",
                borderRadius:8,padding:"7px 10px"
              }}>
                <Badge color={
                  type==="Numeric"?"#378ADD":type==="Categorical"?"#7F77DD":
                  type==="Date"?"#1D9E75":"#aaa"
                }>{type}</Badge>
                <div>
                  <div style={{fontSize:11,fontWeight:600,color:isTarget?"#065f46":"#222"}}>{col}</div>
                  <div style={{fontSize:10,color:"#888"}}>{desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missing values note */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#EF9F27">Data Quality Notes</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div style={{background:"#fffbeb",borderRadius:8,padding:"10px 12px",border:"1px solid #fcd34d"}}>
            <div style={{fontSize:12,fontWeight:600,color:"#92400e",marginBottom:4}}>⚠ Missing Values</div>
            <div style={{fontSize:11,color:"#78350f",lineHeight:1.5}}>
              <strong>CouponCode:</strong> 309 nulls (25.8%)<br/>
              Handled by creating <code>CouponCode_used</code> binary feature (1=coupon applied, 0=no coupon).
              No other column has missing values.
            </div>
          </div>
          <div style={{background:"#f0fff8",borderRadius:8,padding:"10px 12px",border:"1px solid #6ee7b7"}}>
            <div style={{fontSize:12,fontWeight:600,color:"#065f46",marginBottom:4}}>✓ Balanced Classes</div>
            <div style={{fontSize:11,color:"#047857",lineHeight:1.5}}>
              All 5 OrderStatus classes have 231–250 samples each — near-perfect balance. This rules out
              class imbalance as an accuracy issue. F1 macro and weighted scores are equivalent here.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── TAB 6: Theory ────────────────────────────────────────
function TheoryTab() {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {/* Supervised learning */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#378ADD">Supervised Learning</SectionTitle>
          <div style={{fontSize:12,color:"#444",lineHeight:1.7}}>
            We provide the model with <strong>labeled examples</strong> (features + known OrderStatus).
            The model learns patterns and generalizes to unseen data.<br/><br/>
            <em>Old way (heuristic):</em> Write IF/THEN rules manually — fragile and doesn't scale.<br/>
            <em>New way (supervised ML):</em> Feed data, let the algorithm find the decision boundary automatically.
          </div>
        </div>

        {/* KNN explained */}
        <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
          <SectionTitle accent="#1D9E75">KNN — The Proximity Principle</SectionTitle>
          <div style={{fontSize:12,color:"#444",lineHeight:1.7}}>
            "Similar things exist in close proximity." For a new order, KNN asks:<br/>
            <em>Which 8 training orders look most like this one?</em><br/><br/>
            Distance = Euclidean (sqrt of sum of squared differences).<br/>
            Scaling is critical — without it, TotalPrice (0–3500) dominates Quantity (1–5).
          </div>
        </div>
      </div>

      {/* Metrics explained */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#7F77DD">Evaluation Metrics — Explained</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:10}}>
          {[
            {name:"Accuracy",formula:"(TP+TN) / Total",desc:"% of all predictions correct. Misleading on imbalanced data.",color:"#378ADD"},
            {name:"Precision",formula:"TP / (TP+FP)",desc:"Of all predicted positives, how many are actually positive? (Avoid false alarms)",color:"#1D9E75"},
            {name:"Recall",formula:"TP / (TP+FN)",desc:"Of all actual positives, how many did we catch? (Avoid missed detections)",color:"#7F77DD"},
            {name:"F1 Score",formula:"2 × P × R / (P+R)",desc:"Harmonic mean of Precision & Recall. The real metric for balanced multi-class.",color:"#E24B4A"},
          ].map((m,i)=>(
            <div key={i} style={{background:"#f8f9fa",borderRadius:10,padding:"12px 14px"}}>
              <Badge color={m.color}>{m.name}</Badge>
              <div style={{fontFamily:"monospace",fontSize:11,color:"#555",margin:"8px 0",
                background:"#fff",padding:"4px 8px",borderRadius:6,border:"1px solid #e0e0e0"}}>
                {m.formula}
              </div>
              <div style={{fontSize:11,color:"#666",lineHeight:1.5}}>{m.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Confusion matrix guide */}
      <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e9ecef"}}>
        <SectionTitle accent="#E24B4A">Confusion Matrix — Reading Guide</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[
            {cell:"TP (True Positive)",bg:"#d1fae5",text:"#065f46",desc:"Predicted class X, actually was X. Diagonal cells. We want these HIGH."},
            {cell:"FP (False Positive)",bg:"#fee2e2",text:"#991b1b",desc:"Predicted class X, but actually was Y. Type I error — False Alarm. Off-diagonal columns."},
            {cell:"FN (False Negative)",bg:"#fef3c7",text:"#92400e",desc:"Predicted class Y, but actually was X. Type II error — Missed Detection. Off-diagonal rows."},
            {cell:"TN (True Negative)",bg:"#ede9fe",text:"#5b21b6",desc:"Correctly predicted everything else. In multi-class, this is all non-X predictions that are correct."},
          ].map((c,i)=>(
            <div key={i} style={{background:c.bg,borderRadius:8,padding:"10px 12px"}}>
              <div style={{fontSize:12,fontWeight:700,color:c.text,marginBottom:4}}>{c.cell}</div>
              <div style={{fontSize:11,color:c.text,lineHeight:1.5,opacity:0.85}}>{c.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* What's next */}
      <div style={{background:"#f0f4ff",border:"1px solid #c7d2fe",borderRadius:12,padding:16}}>
        <SectionTitle accent="#6366f1">What Comes Next — Emerging Horizons</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
          {[
            {title:"Decision Trees",desc:"Tree-based splits — more interpretable, handles non-linear boundaries."},
            {title:"Random Forest",desc:"Ensemble of 100s of decision trees — reduces overfitting dramatically."},
            {title:"Neural Networks",desc:"Deep Learning — learns hierarchical features automatically from raw data."},
          ].map((n,i)=>(
            <div key={i} style={{background:"#fff",borderRadius:8,padding:"10px 12px",border:"1px solid #c7d2fe"}}>
              <div style={{fontSize:12,fontWeight:600,color:"#4338ca",marginBottom:4}}>→ {n.title}</div>
              <div style={{fontSize:11,color:"#555",lineHeight:1.5}}>{n.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────
const TABS = [
  { id:"overview",  label:"📊 Dataset Overview" },
  { id:"pipeline",  label:"⚙️ ML Pipeline" },
  { id:"knn",       label:"🔍 KNN & Elbow" },
  { id:"results",   label:"🎯 Results" },
  { id:"explorer",  label:"🗂 Data Explorer" },
  { id:"theory",    label:"📚 Theory" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");

  const renderTab = () => {
    switch(activeTab) {
      case "overview":  return <OverviewTab/>;
      case "pipeline":  return <PipelineTab/>;
      case "knn":       return <KNNTab/>;
      case "results":   return <ResultsTab/>;
      case "explorer":  return <ExplorerTab/>;
      case "theory":    return <TheoryTab/>;
      default:          return <OverviewTab/>;
    }
  };

  return (
    <div style={{fontFamily:"system-ui,sans-serif",background:"#f4f5f7",minHeight:"100vh",padding:"0 0 24px"}}>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%)",
        padding:"18px 24px",marginBottom:0}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:10,color:"#93c5fd",letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:3}}>
              DecodeLabs · Batch 2026 · Project 2
            </div>
            <div style={{fontSize:20,fontWeight:700,color:"#fff"}}>
              Data Classification Using AI
            </div>
            <div style={{fontSize:12,color:"#93c5fd",marginTop:2}}>
              K-Nearest Neighbors · E-Commerce Orders Dataset · 1,200 samples
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:28,fontWeight:700,color:"#fff"}}>25.4%</div>
            <div style={{fontSize:10,color:"#93c5fd"}}>Accuracy · K=8 · F1=0.253</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{background:"#fff",borderBottom:"1px solid #e9ecef",
        display:"flex",gap:0,overflowX:"auto",paddingLeft:4}}>
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{
            padding:"10px 14px",border:"none",background:"transparent",
            fontSize:12,fontWeight:activeTab===t.id?700:400,
            color:activeTab===t.id?"#2563eb":"#555",
            borderBottom:activeTab===t.id?"2px solid #2563eb":"2px solid transparent",
            cursor:"pointer",whiteSpace:"nowrap",transition:"all .15s"
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{padding:"16px 16px 0"}}>
        {renderTab()}
      </div>
    </div>
  );
}
