import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { supabase, isSupabaseConfigured } from "./supabase";
import { Search, GraduationCap, BriefcaseBusiness, Globe2, Rocket, Brain, FlaskConical, Handshake, CalendarDays, Menu, X, ShieldCheck, Plus, LogOut, Pencil, Trash2, CheckCircle2, Clock3, ExternalLink, Languages, LayoutDashboard, RefreshCw } from "lucide-react";
import "./styles.css";

const categories = [
  ["scholarships","Scholarships and Grants","Masomo na Ruzuku","🎓"],
  ["internships","Internships","Mafunzo kwa Vitendo","💼"],
  ["fellowships","Fellowships","Programu za Fellowship","🌍"],
  ["entrepreneurship","Entrepreneurship","Ujasiriamali","🚀"],
  ["training","Training and Workshops","Mafunzo na Warsha","🧠"],
  ["research","Research","Utafiti","🔬"],
  ["volunteering","Volunteering","Kujitolea","🤝"],
  ["events","Conferences and Events","Mikutano na Matukio","📅"],
  ["competitions","Competitions","Mashindano","🏆"],
  ["exchange","Exchange Programs","Programu za Kubadilishana","✈️"]
];

const blankForm = {
  title:"", organization:"", category_id:"", description_short:"", description_full:"",
  eligibility:"", benefits:"", country:"Tanzania", location:"", opening_date:"",
  deadline:"", application_instructions:"", application_url:"", source_url:"",
  contact_information:"", image_url:"", language:"en",
  verification_status:"pending", publication_status:"draft", verification_notes:""
};

function App(){
  const [lang,setLang]=useState("en");
  const [items,setItems]=useState([]);
  const [cats,setCats]=useState([]);
  const [loading,setLoading]=useState(true);
  const [query,setQuery]=useState("");
  const [catFilter,setCatFilter]=useState("");
  const [countryFilter,setCountryFilter]=useState("");
  const [selected,setSelected]=useState(null);
  const [adminOpen,setAdminOpen]=useState(location.hash==="#admin");
  const [session,setSession]=useState(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [authBusy,setAuthBusy]=useState(false);
  const [authError,setAuthError]=useState("");
  const [adminRows,setAdminRows]=useState([]);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState(blankForm);
  const [saving,setSaving]=useState(false);
  const [imageUploading,setImageUploading]=useState(false);
  const [message,setMessage]=useState("");
  const [tab,setTab]=useState("all");
  const [mobileMenu,setMobileMenu]=useState(false);
const [openFooterSection,setOpenFooterSection]=useState(null);

  const sw=lang==="sw";
  const t=(en,swText)=>sw?swText:en;

  async function loadPublic(){
    if(!supabase){setItems([]);setCats([]);setLoading(false);return;}
    setLoading(true);
    const [c,o]=await Promise.all([
      supabase.from("categories").select("*").order("name_en"),
      supabase.from("opportunities").select("*, categories(name_en,name_sw,slug)")
        .eq("verification_status","verified").eq("publication_status","published")
        .or(`deadline.is.null,deadline.gte.${new Date().toISOString().slice(0,10)}`)
        .order("created_at",{ascending:false})
    ]);
    if(!c.error)setCats(c.data||[]);
    if(!o.error)setItems(o.data||[]);
    setLoading(false);
  }

  async function loadAdmin(){
    if(!supabase || !session)return;
    const {data,error}=await supabase.from("opportunities").select("*, categories(name_en,name_sw,slug)").order("created_at",{ascending:false});
    if(error){setMessage("Could not load admin records: "+error.message);return;}
    setAdminRows(data||[]);
  }

  useEffect(()=>{
    loadPublic();
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{if(session)loadAdmin();},[session]);
  useEffect(()=>{const onHash=()=>setAdminOpen(location.hash==="#admin");window.addEventListener("hashchange",onHash);return()=>window.removeEventListener("hashchange",onHash)},[]);

  const filtered=useMemo(()=>items.filter(o=>{
    const q=query.toLowerCase();
    const text=[o.title,o.organization,o.description_short,o.country,o.location].filter(Boolean).join(" ").toLowerCase();
    return (!q||text.includes(q))&&(!catFilter||o.categories?.slug===catFilter)&&(!countryFilter||o.country===countryFilter);
  }),[items,query,catFilter,countryFilter]);

  async function signIn(e){
    e.preventDefault();setAuthBusy(true);setAuthError("");
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error)setAuthError(error.message);
    setAuthBusy(false);
  }
  async function signOut(){await supabase.auth.signOut();setSession(null);setAdminRows([]);setMessage("");}
  function startNew(){setEditing("new");setForm(blankForm);setMessage("");}
 function startEdit(row){
  const { categories: _categories, ...opportunity } = row;

  setEditing(row.id);

  setForm({
    ...blankForm,
    ...opportunity,
    category_id: opportunity.category_id || "",
    opening_date: opportunity.opening_date || "",
    deadline: opportunity.deadline || ""
  });

  setMessage("");
}
  async function uploadOpportunityImage(e){
    const file=e.target.files?.[0];
    if(!file)return;

    const allowedTypes=["image/jpeg","image/png","image/webp"];
    if(!allowedTypes.includes(file.type)){
      setMessage("Please choose a JPG, PNG or WEBP image.");
      e.target.value="";
      return;
    }
    if(file.size>5*1024*1024){
      setMessage("Image must be 5 MB or smaller.");
      e.target.value="";
      return;
    }

    setImageUploading(true);
    setMessage("");
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const filePath=`${Date.now()}-${safeName}`;
    const {error}=await supabase.storage
      .from("opportunity-images")
      .upload(filePath,file,{contentType:file.type,upsert:false});

    if(error){
      setMessage("Image upload failed: "+error.message);
    }else{
      const {data}=supabase.storage.from("opportunity-images").getPublicUrl(filePath);
      setForm(current=>({...current,image_url:data.publicUrl}));
      setMessage("Image uploaded. Save the opportunity to keep this image linked to it.");
    }
    setImageUploading(false);
    e.target.value="";
  }

  async function saveOpportunity(e){
    e.preventDefault();setSaving(true);setMessage("");
    const payload={...form,category_id:form.category_id||null,opening_date:form.opening_date||null,deadline:form.deadline||null,updated_at:new Date().toISOString(),created_by:session.user.id};
    let result;
    if(editing==="new") result=await supabase.from("opportunities").insert(payload);
    else result=await supabase.from("opportunities").update(payload).eq("id",editing);
    if(result.error){setMessage("Save failed: "+result.error.message);}
    else {setMessage("Opportunity saved.");setEditing(null);await loadAdmin();await loadPublic();}
    setSaving(false);
  }
  async function updateRow(id,patch){
    const {error}=await supabase.from("opportunities").update({...patch,updated_at:new Date().toISOString()}).eq("id",id);
    if(error)setMessage("Update failed: "+error.message);
    else {setMessage("Opportunity updated.");await loadAdmin();await loadPublic();}
  }
  async function deleteRow(id){
    if(!confirm("Delete this opportunity permanently?"))return;
    const {error}=await supabase.from("opportunities").delete().eq("id",id);
    if(error)setMessage("Delete failed: "+error.message);
    else {setMessage("Opportunity deleted.");await loadAdmin();await loadPublic();}
  }

  const counts={
    all:adminRows.length,
    pending:adminRows.filter(x=>x.verification_status==="pending").length,
    verified:adminRows.filter(x=>x.verification_status==="verified").length,
    published:adminRows.filter(x=>x.publication_status==="published").length,
    expired:adminRows.filter(x=>x.deadline&&x.deadline<new Date().toISOString().slice(0,10)).length
  };
  const visibleAdmin=adminRows.filter(x=>{
    if(tab==="pending")return x.verification_status==="pending";
    if(tab==="verified")return x.verification_status==="verified";
    if(tab==="published")return x.publication_status==="published";
    if(tab==="expired")return x.deadline&&x.deadline<new Date().toISOString().slice(0,10);
    return true;
  });

  return <div>
   <header className="nav"><div className="container nav-inner">
          <a className="brand" href="#"><span className="brand-mark">✦</span><span>STUDENT OPPORTUNITY HUB<small>AMKA MSOMI INITIATIVE</small></span></a>
     
<nav className={mobileMenu ? "nav-links open" : "nav-links"}>
  <a href="#home" onClick={() => setMobileMenu(false)}>
    {t("Home", "Nyumbani")}
  </a>

  <a href="#opportunities" onClick={() => setMobileMenu(false)}>
    {t("Opportunities", "Fursa")}
  </a>

  <a href="#categories" onClick={() => setMobileMenu(false)}>
    {t("Opportunity Categories", "Makundi ya Fursa")}
  </a>

 <a href="#about" onClick={(e) => {
  e.preventDefault();
  setMobileMenu(false);
  setTimeout(() => {
    document.getElementById("about")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 100);
}}>
    {t("About Us", "Kuhusu Sisi")}
  </a>

  <a href="#contact" onClick={() => setMobileMenu(false)}>
    {t("Contact Us", "Wasiliana Nasi")}
  </a>
</nav>

      <div className="nav-actions"><button className="lang-btn" onClick={()=>setLang(sw?"en":"sw")}><Languages size={16}/>{sw?"EN":"SW"}</button><button className="icon-btn mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu?<X/>:<Menu/>}</button><button className="admin-link" onClick={()=>{location.hash="admin";setAdminOpen(true)}}><ShieldCheck size={16}/>{t("Admin","Msimamizi")}</button></div>
    </div></header>

    {!adminOpen ? <>
      <section className="hero" id="home"><div className="container hero-grid"><div><div className="eyebrow"><span className="pulse"></span>{t("YOUR NEXT STEP STARTS HERE","HATUA YAKO INAYOFUATA INAANZIA HAPA")}</div><h1>{t("Discover opportunities.","Gundua fursa.")}<br/><span>{t("Unlock your potential.","Fungua uwezo wako.")}</span></h1><p>{t("Find scholarships, internships, fellowships, training and other opportunities selected for university and college students in Tanzania.","Pata taarifa za ufadhili wa masomo, internship, fellowship, mafunzo na fursa nyingine kwa wanachuo nchini Tanzania.")}</p><div className="hero-search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("Search opportunities...","Tafuta fursa...")}/><button onClick={()=>document.getElementById("opportunities").scrollIntoView({behavior:"smooth"})}>{t("Search","Tafuta")} →</button></div><div className="hero-note">{t("Free access • Bilingual • Verified opportunities","Bure • Lugha mbili • Fursa zilizohakikiwa")}</div></div><aside className="hero-panel"><h3>{t("A clearer path to your next opportunity","Njia rahisi ya kufikia fursa yako inayofuata")}</h3><div className="stat-grid"><div><strong>{categories.length.toString().padStart(2,"0")}</strong><small>{t("Categories","Makundi")}</small></div><div><strong>02</strong><small>{t("Languages","Lugha")}</small></div><div><strong>100%</strong><small>{t("Free access","Bure")}</small></div><div><strong>24/7</strong><small>{t("Explore online","Mtandaoni")}</small></div></div><p>{t("Always confirm details with the official opportunity provider before applying.","Hakiki taarifa kwa mtoa fursa rasmi kabla ya kutuma maombi.")}</p></aside></div></section>

      <section className="section" id="categories"><div className="container"><div className="section-head"><div><div className="kicker">{t("EXPLORE BY INTEREST","TAFUTA KWA KUNDI")}</div><h2>{t("What opportunity are you looking for?","Unatafuta fursa ya aina gani?")}</h2><p>{t("Choose a category to discover opportunities that match your goals.","Chagua kundi ili kuona fursa zinazolingana na malengo yako.")}</p></div></div><div className="category-grid">{categories.map(c=><button key={c[0]} className={"category "+(catFilter===c[0]?"active":"")} onClick={()=>{setCatFilter(catFilter===c[0]?"":c[0]);document.getElementById("opportunities").scrollIntoView({behavior:"smooth"})}}><span>{c[3]}</span><div><b>{sw?c[2]:c[1]}</b><small>{t("Explore opportunities","Chunguza fursa")}</small></div></button>)}</div></div></section>

      
<section className="section latest-section" id="latest-opportunities">
  <div className="container">
    <div className="section-head">
      <div>
        <div className="kicker">
          {t("RECENTLY ADDED", "ZILIZOONGEZWA HIVI KARIBUNI")}
        </div>
        <h2>
          {t("Latest Opportunities", "Fursa Mpya")}
        </h2>
        <p>
          {t(
            "Explore the latest verified opportunities selected for students.",
            "Chunguza fursa mpya zilizohakikiwa kwa ajili ya wanachuo."
          )}
        </p>
      </div>
      <button
        className="refresh-btn"
        onClick={() => document.getElementById("opportunities").scrollIntoView({behavior:"smooth"})}
      >
        {t("View all", "Angalia zote")} →
      </button>
    </div>

    <div className="opportunity-grid">
      {items.slice(0, 6).map(o => (
        <article className="opp-card" key={o.id}>
          {o.image_url && (
            <img
              src={o.image_url}
              alt={`${o.title} poster`}
              style={{
                width:"100%",
                maxHeight:"190px",
                objectFit:"contain",
                borderRadius:"10px",
                marginBottom:"14px"
              }}
            />
          )}

          <div className="card-top">
            <span className="pill">
              {sw ? o.categories?.name_sw : o.categories?.name_en}
            </span>
            <span className="verified">
              <ShieldCheck size={13}/>
              {t("Verified", "Imethibitishwa")}
            </span>
          </div>

          <h3>{o.title}</h3>
          <div className="org">{o.organization}</div>
          <p>{o.description_short}</p>

          <div className="card-meta">
            <span>◎ {o.location || o.country || "—"}</span>
            <span>
              ◷ {t("Deadline", "Mwisho")}: {o.deadline || t("Not specified", "Haijaainishwa")}
            </span>
          </div>

          <button className="text-action" onClick={() => setSelected(o)}>
            {t("View details", "Angalia maelezo")} →
          </button>
        </article>
      ))}

      {!loading && items.length === 0 && (
        <div className="empty">
          {t(
            "New opportunities will appear here when published.",
            "Fursa mpya zitaonekana hapa zitakapochapishwa."
          )}
        </div>
      )}
    </div>
  </div>
</section>
<section className="section listings" id="opportunities"><div className="container"><div className="section-head"><div><div className="kicker">{t("OPPORTUNITY DIRECTORY","ORODHA YA FURSA")}</div><h2>{t("Explore opportunities","Chunguza fursa")}</h2><p>{t("Browse genuine opportunities that have been reviewed before publication.","Chunguza fursa zilizopitiwa kabla ya kuchapishwa.")}</p></div><button className="refresh-btn" onClick={loadPublic}><RefreshCw size={15}/>{t("Refresh","Sasisha")}</button></div><div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("Search title or organization","Tafuta jina au taasisi")}/><select value={catFilter} onChange={e=>setCatFilter(e.target.value)}><option value="">{t("All categories","Makundi yote")}</option>{cats.map(c=><option key={c.id} value={c.slug}>{sw?c.name_sw:c.name_en}</option>)}</select><select value={countryFilter} onChange={e=>setCountryFilter(e.target.value)}><option value="">{t("All countries","Nchi zote")}</option>{[...new Set(items.map(x=>x.country).filter(Boolean))].sort().map(x=><option key={x}>{x}</option>)}</select><button className="clear-btn" onClick={()=>{setQuery("");setCatFilter("");setCountryFilter("")}}>{t("Clear","Ondoa")}</button></div><div className="result-count">{loading?t("Loading opportunities...","Inapakia fursa..."):`${filtered.length} ${t("verified opportunities","fursa zilizohakikiwa")}`}</div><div className="opportunity-grid">{filtered.map(o=><article className="opp-card" key={o.id}>{o.image_url&&<img src={o.image_url} alt={`${o.title} poster`} style={{width:"100%",maxHeight:"190px",objectFit:"contain",borderRadius:"10px",marginBottom:"14px"}}/>}<div className="card-top"><span className="pill">{sw?o.categories?.name_sw:o.categories?.name_en}</span><span className="verified"><ShieldCheck size={13}/> {t("Verified","Imethibitishwa")}</span></div><h3>{o.title}</h3><div className="org">{o.organization}</div><p>{o.description_short}</p><div className="card-meta"><span>◎ {o.location||o.country||"—"}</span><span>◷ {t("Deadline","Mwisho")}: {o.deadline||t("Not specified","Haijaainishwa")}</span></div><button className="text-action" onClick={()=>setSelected(o)}>{t("View details","Angalia maelezo")} →</button></article>)}{!loading&&filtered.length===0&&<div className="empty">{t("No verified opportunities are currently available. Please check again soon.","Kwa sasa hakuna fursa zilizohakikiwa. Tafadhali tembelea tena baadaye.")}</div>}</div></div></section>

      <section className="section"><div className="container"><div className="kicker">{t("HOW IT WORKS","INAVYOFANYA KAZI")}</div><h2>{t("From discovery to application","Kutoka kugundua hadi kutuma maombi")}</h2><div className="steps">{[[t("Discover","Gundua"),t("Browse opportunities from different fields and providers.","Chunguza fursa kutoka sekta na taasisi mbalimbali.")],[t("Check eligibility","Angalia vigezo"),t("Read the requirements, benefits and closing date.","Soma vigezo, manufaa na tarehe ya mwisho.")],[t("Prepare","Jiandae"),t("Use practical resources to prepare a strong application.","Tumia miongozo kuandaa maombi bora.")],[t("Apply","Tuma maombi"),t("Apply directly through the official provider link.","Tuma maombi kupitia kiungo rasmi.")]].map((s,i)=><div className="step-card" key={i}><span>{i+1}</span><h3>{s[0]}</h3><p>{s[1]}</p></div>)}</div></div></section>
      
<section className="section about-section" id="about">
  <div className="container about-panel">
    <div className="kicker">{t("ABOUT AMKA MSOMI","KUHUSU AMKA MSOMI")}</div>

    <h2>{t("Education beyond grades. Opportunities beyond limits.","Elimu zaidi ya alama. Fursa zaidi ya mipaka.")}</h2>

    <p>
      {t(
        "Amka Msomi Initiative is committed to helping young people discover their potential, use education meaningfully and become positive contributors to society. Through Student Opportunity Hub, we connect university and college students with opportunities, information and resources that support their academic, professional and personal growth.",
        "Amka Msomi Initiative inalenga kuwasaidia vijana kugundua uwezo wao, kuitumia elimu kwa manufaa na kuwa watu wenye mchango chanya katika jamii. Kupitia Student Opportunity Hub, tunaunganisha wanafunzi wa vyuo na taarifa za fursa pamoja na rasilimali zinazowawezesha kukua kitaaluma, kikazi na kibinafsi."
      )}
    </p>

    <b>Learn. Apply. Grow.</b>
  </div>
</section>

      


<footer className="site-footer" id="contact">
  <div className="container footer-grid">

    <div className="footer-brand">
      <h3>STUDENT OPPORTUNITY HUB</h3>
      <p>Discover Opportunities. Unlock Potential.</p>
      <p>
        Empowering students to discover opportunities
        and unlock their potential.
      </p>
    </div>

    <div className={`footer-contact footer-accordion ${openFooterSection === "contact" ? "active" : ""}`}>
      <button
        className="footer-accordion-title"
        onClick={() => setOpenFooterSection(openFooterSection === "contact" ? null : "contact")}
        aria-expanded={openFooterSection === "contact"}
      >
        <span>Contact Us</span>
        <span className="footer-accordion-icon">{openFooterSection === "contact" ? "−" : "+"}</span>
      </button>

      <div className="footer-accordion-content">
        <p>📧 <a href="mailto:info@studentopportunityhub.com">info@studentopportunityhub.com</a></p>
        <p>📞 <a href="tel:+255700000000">+255 700 000 000</a></p>
        <p>📍 Tanzania</p>
        <p>🕒 Monday – Friday, 8:00 AM – 5:00 PM</p>
      </div>
    </div>

    <div className={`footer-links footer-accordion ${openFooterSection === "links" ? "active" : ""}`}>
      <button
        className="footer-accordion-title"
        onClick={() => setOpenFooterSection(openFooterSection === "links" ? null : "links")}
        aria-expanded={openFooterSection === "links"}
      >
        <span>Quick Links</span>
        <span className="footer-accordion-icon">{openFooterSection === "links" ? "−" : "+"}</span>
      </button>

      <div className="footer-accordion-content">
        <a href="#home">Home</a>
        <a href="#opportunities">Opportunities</a>
        <a href="#categories">Opportunity Categories</a>
        <a href="#about">About Us</a>
        <a href="#contact">Contact Us</a>
      </div>
    </div>

    <div className={`footer-social footer-accordion ${openFooterSection === "social" ? "active" : ""}`}>
      <button
        className="footer-accordion-title"
        onClick={() => setOpenFooterSection(openFooterSection === "social" ? null : "social")}
        aria-expanded={openFooterSection === "social"}
      >
        <span>Follow Us</span>
        <span className="footer-accordion-icon">{openFooterSection === "social" ? "−" : "+"}</span>
      </button>

      <div className="footer-accordion-content">
        <p>
          Instagram: <a href="https://www.instagram.com/studentopportunityhub/" target="_blank" rel="noreferrer">
            @studentopportunityhub
          </a>
        </p>
        <p>
          Facebook: <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
            Student Opportunity Hub
          </a>
        </p>
      </div>
    </div>

  </div>

  <div className="container footer-bottom">
    <span>© {new Date().getFullYear()} Student Opportunity Hub</span>
    <span>Powered by Amka Msomi Initiative</span>
  </div>
</footer>


    </>: <main className="admin-page"><div className="container">
      <div className="admin-header"><div><div className="kicker">STUDENT OPPORTUNITY HUB</div><h1>Admin Dashboard</h1><p>Manage, verify and publish student opportunities.</p></div><button className="back-btn" onClick={()=>{location.hash="";setAdminOpen(false)}}>← Public website</button></div>
      {!isSupabaseConfigured?<div className="notice danger">Supabase is not configured. Create your .env file using the supplied setup guide, then restart the app.</div>:!session?<div className="login-card"><ShieldCheck size={34}/><h2>Administrator login</h2><p>Sign in using the administrator account created in Supabase Authentication.</p><form onSubmit={signIn}><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{authError&&<div className="notice danger">{authError}</div>}<button className="primary-btn" disabled={authBusy}>{authBusy?"Signing in...":"Sign in"}</button></form></div>:<><div className="admin-toolbar"><span>Signed in as <b>{session.user.email}</b></span><div><button className="refresh-btn" onClick={loadAdmin}><RefreshCw size={15}/> Refresh</button><button className="logout-btn" onClick={signOut}><LogOut size={15}/> Sign out</button></div></div>{message&&<div className="notice">{message}</div>}<div className="stats-row">{[["All opportunities",counts.all],["Pending verification",counts.pending],["Verified",counts.verified],["Published",counts.published],["Expired",counts.expired]].map(x=><div className="admin-stat" key={x[0]}><span>{x[0]}</span><strong>{x[1]}</strong></div>)}</div>{editing!==null?<form className="editor-card" onSubmit={saveOpportunity}><div className="editor-head"><h2>{editing==="new"?"Add opportunity":"Edit opportunity"}</h2><button type="button" className="clear-btn" onClick={()=>setEditing(null)}>Cancel</button></div><div className="form-grid">
      {[
        ["title","Opportunity title","text",true],["organization","Organization","text",true],["country","Country","text",false],["location","Location","text",false],["opening_date","Opening date","date",false],["deadline","Application deadline","date",false],["application_url","Application URL","url",true],["source_url","Source URL","url",true],["contact_information","Contact information","text",false]
      ].map(f=><label key={f[0]}>{f[1]}{f[2]==="date"?<input type="date" required={f[3]} value={form[f[0]]||""} onChange={e=>setForm({...form,[f[0]]:e.target.value})}/>:<input type={f[2]} required={f[3]} value={form[f[0]]||""} onChange={e=>setForm({...form,[f[0]]:e.target.value})}/>}</label>)}
      <div className="full" style={{display:"grid",gap:"10px"}}>
        <label>Upload poster or image (JPG, PNG or WEBP · Max 5 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadOpportunityImage} disabled={imageUploading}/>
        </label>
        {imageUploading&&<small>Uploading image...</small>}
        <label>Or paste Image URL
          <input type="url" value={form.image_url||""} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://example.com/poster.jpg"/>
        </label>
        {form.image_url&&<div>
          <small>Image preview</small>
          <img src={form.image_url} alt="Opportunity poster preview" style={{display:"block",maxWidth:"100%",maxHeight:"220px",objectFit:"contain",marginTop:"6px",borderRadius:"10px"}}/>
        </div>}
      </div>
      <label>Category<select required value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Select category</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name_en}</option>)}</select></label>
      <label>Language<select value={form.language} onChange={e=>setForm({...form,language:e.target.value})}><option value="en">English</option><option value="sw">Kiswahili</option></select></label>
      <label className="full">Short description<textarea required value={form.description_short||""} onChange={e=>setForm({...form,description_short:e.target.value})}/></label>
      <label className="full">Full description<textarea value={form.description_full||""} onChange={e=>setForm({...form,description_full:e.target.value})}/></label>
      <label className="full">Eligibility requirements<textarea value={form.eligibility||""} onChange={e=>setForm({...form,eligibility:e.target.value})}/></label>
      <label className="full">Benefits<textarea value={form.benefits||""} onChange={e=>setForm({...form,benefits:e.target.value})}/></label>
      <label className="full">Application instructions<textarea value={form.application_instructions||""} onChange={e=>setForm({...form,application_instructions:e.target.value})}/></label>
      <label className="full">Internal verification notes<textarea value={form.verification_notes||""} onChange={e=>setForm({...form,verification_notes:e.target.value})}/></label>
    </div><div className="form-actions"><button className="primary-btn" disabled={saving}>{saving?"Saving...":"Save opportunity"}</button></div></form>:<><div className="admin-controls"><div className="tabs">{[["all","All"],["pending","Pending"],["verified","Verified"],["published","Published"],["expired","Expired"]].map(x=><button className={tab===x[0]?"selected":""} key={x[0]} onClick={()=>setTab(x[0])}>{x[1]} ({counts[x[0]]})</button>)}</div><button className="primary-btn" onClick={startNew}><Plus size={17}/> Add opportunity</button></div><div className="table-wrap"><table><thead><tr><th>Opportunity</th><th>Deadline</th><th>Verification</th><th>Publication</th><th>Actions</th></tr></thead><tbody>{visibleAdmin.map(o=><tr key={o.id}><td><b>{o.title}</b><small>{o.organization}</small></td><td>{o.deadline||"—"}{o.deadline&&o.deadline<new Date().toISOString().slice(0,10)&&<small className="expired-label">Expired</small>}</td><td><span className={"status "+o.verification_status}>{o.verification_status}</span></td><td><span className={"status "+o.publication_status}>{o.publication_status}</span></td><td><div className="row-actions"><button title="Edit" onClick={()=>startEdit(o)}><Pencil size={15}/></button>{o.verification_status!=="verified"?<button title="Mark verified" onClick={()=>updateRow(o.id,{verification_status:"verified",verified_by:session.user.id})}><CheckCircle2 size={15}/></button>:<button title="Reject verification" onClick={()=>updateRow(o.id,{verification_status:"rejected",publication_status:"unpublished"})}>Reject</button>}{o.verification_status==="verified"&&o.publication_status!=="published"&&<button title="Publish" onClick={()=>updateRow(o.id,{publication_status:"published"})}>Publish</button>}{o.publication_status==="published"&&<button title="Unpublish" onClick={()=>updateRow(o.id,{publication_status:"unpublished"})}>Unpublish</button>}<button title="Delete" onClick={()=>deleteRow(o.id)}><Trash2 size={15}/></button></div></td></tr>)}{visibleAdmin.length===0&&<tr><td colSpan="5" className="empty-cell">No opportunities in this view yet.</td></tr>}</tbody></table></div></>}</>}
    </div></main>}

    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="detail-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}>×</button><span className="pill">{sw?selected.categories?.name_sw:selected.categories?.name_en}</span>{selected.image_url&&<img src={selected.image_url} alt={`${selected.title} poster`} style={{display:"block",width:"100%",maxHeight:"300px",objectFit:"contain",margin:"16px 0",borderRadius:"12px"}}/>}<h2>{selected.title}</h2><p className="org">{selected.organization}</p><p>{selected.description_full||selected.description_short}</p>{selected.eligibility&&<section><h3>{t("Eligibility","Vigezo")}</h3><p>{selected.eligibility}</p></section>}{selected.benefits&&<section><h3>{t("Benefits","Manufaa")}</h3><p>{selected.benefits}</p></section>}{selected.application_instructions&&<section><h3>{t("How to apply","Namna ya kutuma maombi")}</h3><p>{selected.application_instructions}</p></section>}<p><b>{t("Deadline:","Mwisho:")}</b> {selected.deadline||"—"}</p><a className="primary-btn link-btn" href={selected.application_url} target="_blank" rel="noreferrer">Apply through official link <ExternalLink size={15}/></a><p className="source-note">Source: <a href={selected.source_url} target="_blank" rel="noreferrer">{selected.source_url}</a></p></div></div>}
    {!isSupabaseConfigured&&<div className="config-banner">Setup required: add your Supabase URL and publishable key in the .env file.</div>}
  </div>
}

createRoot(document.getElementById("root")).render(<App/>);
