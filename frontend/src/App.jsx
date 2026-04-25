import { useState, useEffect, useRef, createContext, useContext } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// CONFIG  — change port here if needed
// ─────────────────────────────────────────────────────────────────────────────
const API = "http://127.0.0.1:5001/api";

// ─────────────────────────────────────────────────────────────────────────────
// AUTH CONTEXT
// ─────────────────────────────────────────────────────────────────────────────
const AuthCtx = createContext(null);
const useAuth = () => useContext(AuthCtx);

// ─────────────────────────────────────────────────────────────────────────────
// API HELPER
// ─────────────────────────────────────────────────────────────────────────────
async function api(path, opts = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res  = await fetch(API + path, { headers, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL CSS
// ─────────────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Space+Mono:wght@400;700&display=swap');
:root{--bg:#080812;--s1:#0e0e1f;--s2:#14142a;--s3:#1c1c38;--b:rgba(108,99,255,.18);--a:#6c63ff;--a2:#ff6b9d;--a3:#00d4aa;--t:#f0eeff;--t2:#a09cc0;--t3:#5a5680;}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body,#root{height:100%;overflow:hidden;}
body{font-family:'Outfit',sans-serif;background:var(--bg);color:var(--t);}
::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:var(--s1);}::-webkit-scrollbar-thumb{background:var(--a);border-radius:3px;}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes typing{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-7px)}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.fade{animation:fadeUp .35s ease both;}
.spin{display:inline-block;width:18px;height:18px;border:2px solid rgba(108,99,255,.25);border-top-color:var(--a);border-radius:50%;animation:spin .7s linear infinite;}
`;

function injectCSS() {
  if (!document.getElementById("studyai-css")) {
    const s = document.createElement("style");
    s.id = "studyai-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────────────────────
let _addToast = null;
function Toast() {
  const [toasts, set] = useState([]);
  _addToast = (msg, type = "success") => {
    const id = Date.now();
    set(p => [...p, { id, msg, type }]);
    setTimeout(() => set(p => p.filter(t => t.id !== id)), 4000);
  };
  const base = { position:"fixed", bottom:20, right:20, zIndex:9999, display:"flex", flexDirection:"column", gap:8 };
  const item = (t) => ({
    background:"var(--s1)", border:`1px solid ${t.type==="error"?"rgba(255,80,80,.4)":"rgba(0,212,170,.4)"}`,
    color: t.type==="error"?"#ff5050":"var(--a3)",
    borderRadius:10, padding:"12px 18px", fontSize:13, minWidth:260,
    boxShadow:"0 6px 24px rgba(0,0,0,.4)", animation:"fadeUp .3s ease"
  });
  return <div style={base}>{toasts.map(t=><div key={t.id} style={item(t)}>{t.type==="error"?"✕":"✓"} {t.msg}</div>)}</div>;
}
const toast = (msg, type) => _addToast?.(msg, type);

// ─────────────────────────────────────────────────────────────────────────────
// SMALL REUSABLE COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────
const Btn = ({ children, variant="primary", size="md", style:s={}, ...p }) => {
  const base = { display:"inline-flex", alignItems:"center", gap:6, border:"none", cursor:"pointer",
    fontFamily:"Outfit,sans-serif", fontWeight:600, borderRadius:10, transition:"all .2s", textDecoration:"none" };
  const sz   = size==="sm" ? { padding:"6px 12px", fontSize:12 } : { padding:"10px 20px", fontSize:14 };
  const vars = {
    primary:  { background:"linear-gradient(135deg,var(--a),#8b83ff)", color:"#fff", boxShadow:"0 4px 16px rgba(108,99,255,.3)" },
    secondary:{ background:"var(--s2)", color:"var(--t)", border:"1px solid var(--b)" },
    danger:   { background:"rgba(255,80,80,.1)", color:"#ff5050", border:"1px solid rgba(255,80,80,.3)" },
    ghost:    { background:"transparent", color:"var(--t2)", padding:"6px 10px" },
  };
  return <button style={{...base,...sz,...vars[variant],...s}} {...p}>{children}</button>;
};

const Input = ({ label, ...p }) => (
  <div style={{ marginBottom:16 }}>
    {label && <label style={{ display:"block", fontSize:12, fontWeight:600, color:"var(--t2)", marginBottom:6, letterSpacing:.3 }}>{label}</label>}
    <input style={{ width:"100%", background:"var(--s2)", border:"1px solid var(--b)", borderRadius:10,
      padding:"11px 14px", fontFamily:"Outfit,sans-serif", fontSize:14, color:"var(--t)", outline:"none",
      transition:"border-color .2s" }}
      onFocus={e=>e.target.style.borderColor="var(--a)"}
      onBlur={e=>e.target.style.borderColor="rgba(108,99,255,.18)"}
      {...p} />
  </div>
);

const Textarea = ({ label, ...p }) => (
  <div style={{ marginBottom:16 }}>
    {label && <label style={{ display:"block", fontSize:12, fontWeight:600, color:"var(--t2)", marginBottom:6 }}>{label}</label>}
    <textarea style={{ width:"100%", background:"var(--s2)", border:"1px solid var(--b)", borderRadius:10,
      padding:"11px 14px", fontFamily:"Outfit,sans-serif", fontSize:14, color:"var(--t)", outline:"none",
      resize:"vertical", minHeight:80 }}
      onFocus={e=>e.target.style.borderColor="var(--a)"}
      onBlur={e=>e.target.style.borderColor="rgba(108,99,255,.18)"}
      {...p} />
  </div>
);

const Card = ({ children, style:s={}, onClick }) => (
  <div onClick={onClick} style={{ background:"var(--s1)", border:"1px solid var(--b)", borderRadius:16,
    padding:24, transition:"all .2s", cursor:onClick?"pointer":"default", ...s }}
    onMouseEnter={onClick?e=>{e.currentTarget.style.borderColor="rgba(108,99,255,.4)";e.currentTarget.style.boxShadow="0 0 32px rgba(108,99,255,.12)"}:null}
    onMouseLeave={onClick?e=>{e.currentTarget.style.borderColor="rgba(108,99,255,.18)";e.currentTarget.style.boxShadow="none"}:null}>
    {children}
  </div>
);

const Modal = ({ title, onClose, children }) => (
  <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.7)", backdropFilter:"blur(8px)",
    display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }}
    onClick={onClose}>
    <div style={{ background:"var(--s1)", border:"1px solid var(--b)", borderRadius:20, padding:32,
      width:"90%", maxWidth:460, boxShadow:"0 24px 80px rgba(0,0,0,.6)", animation:"fadeUp .3s ease" }}
      onClick={e=>e.stopPropagation()}>
      <div style={{ fontSize:18, fontWeight:800, marginBottom:20, background:"linear-gradient(135deg,var(--t),var(--a))",
        WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>{title}</div>
      {children}
    </div>
  </div>
);

const Badge = ({ children, color="green" }) => {
  const colors = { green:"rgba(0,212,170,.12);color:var(--a3);border:1px solid rgba(0,212,170,.3)",
    red:"rgba(255,80,80,.12);color:#ff5050;border:1px solid rgba(255,80,80,.3)",
    purple:"rgba(108,99,255,.12);color:var(--a);border:1px solid rgba(108,99,255,.3)" };
  const [bg,...rest] = colors[color].split(";");
  return <span style={{ display:"inline-flex", alignItems:"center", padding:"3px 10px", borderRadius:100,
    fontSize:11, fontWeight:700, fontFamily:"Space Mono,monospace", background:bg,
    ...Object.fromEntries(rest.map(r=>r.split(":"))) }}>{children}</span>;
};

// ─────────────────────────────────────────────────────────────────────────────
// AUTH PAGES
// ─────────────────────────────────────────────────────────────────────────────
const AuthWrap = ({ children }) => (
  <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
    background:"radial-gradient(ellipse at 20% 20%,rgba(108,99,255,.15) 0%,transparent 50%),radial-gradient(ellipse at 80% 80%,rgba(255,107,157,.1) 0%,transparent 50%),var(--bg)",
    padding:20, overflow:"auto" }}>
    <div style={{ width:"100%", maxWidth:420, background:"rgba(14,14,31,.97)", border:"1px solid var(--b)",
      borderRadius:24, padding:40, boxShadow:"0 32px 80px rgba(0,0,0,.5),0 0 40px rgba(108,99,255,.08)",
      animation:"fadeUp .5s ease" }}>
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <div style={{ display:"inline-flex", width:56, height:56, background:"linear-gradient(135deg,var(--a),var(--a2))",
          borderRadius:16, alignItems:"center", justifyContent:"center", fontSize:26,
          boxShadow:"0 8px 32px rgba(108,99,255,.4)", marginBottom:12, animation:"float 3s ease-in-out infinite" }}>🎓</div>
        <div style={{ fontSize:24, fontWeight:800, color:"var(--t)" }}>StudyAI</div>
        <div style={{ fontSize:12, color:"var(--t3)", fontFamily:"Space Mono,monospace", marginTop:2 }}>by Karim Hasabelnaby</div>
      </div>
      {children}
    </div>
  </div>
);

function LoginPage({ go }) {
  const { login } = useAuth();
  const [f, setF] = useState({ email:"", password:"" });
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const d = await api("/auth/login", { method:"POST", body:JSON.stringify(f) });
      login(d.token, d.user);
      toast("Welcome back! 🎉");
    } catch(err) {
      if (err.message.includes("not verified")) go("verify", { email: f.email });
      else toast(err.message, "error");
    } finally { setLoading(false); }
  };

  return (
    <AuthWrap>
      <div style={{ fontSize:20, fontWeight:700, marginBottom:6 }}>Sign In</div>
      <div style={{ fontSize:13, color:"var(--t2)", marginBottom:24 }}>Welcome back to your AI tutor</div>
      <form onSubmit={submit}>
        <Input label="Email" type="email" placeholder="you@example.com" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))} required />
        <Input label="Password" type="password" placeholder="••••••••" value={f.password} onChange={e=>setF(p=>({...p,password:e.target.value}))} required />
        <div style={{ textAlign:"right", marginTop:-8, marginBottom:16 }}>
          <span style={{ fontSize:12, color:"var(--a)", cursor:"pointer" }} onClick={()=>go("forgot")}>Forgot password?</span>
        </div>
        <Btn style={{ width:"100%", justifyContent:"center" }} disabled={loading}>
          {loading ? <span className="spin"/> : "Sign In →"}
        </Btn>
      </form>
      <div style={{ textAlign:"center", marginTop:20, fontSize:13, color:"var(--t2)" }}>
        No account? <span style={{ color:"var(--a)", cursor:"pointer", fontWeight:600 }} onClick={()=>go("register")}>Sign up</span>
      </div>
      <div style={{ marginTop:20, padding:12, background:"var(--s2)", borderRadius:10, fontSize:11, color:"var(--t3)", fontFamily:"Space Mono,monospace", textAlign:"center" }}>
        Admin: admin@studyai.com / admin123
      </div>
    </AuthWrap>
  );
}

function RegisterPage({ go }) {
  const [f, setF] = useState({ name:"", email:"", password:"" });
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      await api("/auth/register", { method:"POST", body:JSON.stringify(f) });
      toast("Account created! Check backend console for OTP if email not configured.");
      go("verify", { email: f.email });
    } catch(err) { toast(err.message, "error"); }
    finally { setLoading(false); }
  };

  return (
    <AuthWrap>
      <div style={{ fontSize:20, fontWeight:700, marginBottom:6 }}>Create Account</div>
      <div style={{ fontSize:13, color:"var(--t2)", marginBottom:24 }}>Start your AI learning journey</div>
      <form onSubmit={submit}>
        <Input label="Full Name" placeholder="Your name" value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))} required />
        <Input label="Email" type="email" placeholder="you@example.com" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))} required />
        <Input label="Password (min 6 chars)" type="password" placeholder="••••••••" value={f.password} onChange={e=>setF(p=>({...p,password:e.target.value}))} required minLength={6} />
        <Btn style={{ width:"100%", justifyContent:"center" }} disabled={loading}>
          {loading ? <span className="spin"/> : "Create Account →"}
        </Btn>
      </form>
      <div style={{ textAlign:"center", marginTop:20, fontSize:13, color:"var(--t2)" }}>
        Have an account? <span style={{ color:"var(--a)", cursor:"pointer", fontWeight:600 }} onClick={()=>go("login")}>Sign in</span>
      </div>
    </AuthWrap>
  );
}

function VerifyPage({ go, email }) {
  const [otp, setOtp] = useState(["","","","","",""]);
  const [loading, setLoading] = useState(false);
  const refs = Array.from({length:6}, ()=>useRef(null));

  const change = (i, v) => {
    if (!/^\d?$/.test(v)) return;
    const n=[...otp]; n[i]=v; setOtp(n);
    if (v && i<5) refs[i+1].current?.focus();
  };
  const keydown = (i, e) => {
    if (e.key==="Backspace" && !otp[i] && i>0) refs[i-1].current?.focus();
  };

  const submit = async e => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) { toast("Enter all 6 digits", "error"); return; }
    setLoading(true);
    try {
      await api("/auth/verify-otp", { method:"POST", body:JSON.stringify({ email, otp:code }) });
      toast("Email verified! Please log in.");
      go("login");
    } catch(err) { toast(err.message, "error"); }
    finally { setLoading(false); }
  };

  const resend = async () => {
    try { await api("/auth/resend-otp", { method:"POST", body:JSON.stringify({email}) }); toast("OTP resent! Check backend console too."); }
    catch(err) { toast(err.message, "error"); }
  };

  return (
    <AuthWrap>
      <div style={{ fontSize:20, fontWeight:700, marginBottom:6 }}>Verify Email</div>
      <div style={{ fontSize:13, color:"var(--t2)", marginBottom:8 }}>Enter the 6-digit code sent to:</div>
      <div style={{ fontSize:13, color:"var(--a)", fontWeight:600, marginBottom:4 }}>{email}</div>
      <div style={{ fontSize:11, color:"var(--t3)", marginBottom:24, padding:"8px 12px", background:"var(--s2)", borderRadius:8, fontFamily:"Space Mono,monospace" }}>
        💡 If email not configured, check your backend terminal for the OTP code
      </div>
      <form onSubmit={submit}>
        <div style={{ display:"flex", gap:8, justifyContent:"center", marginBottom:24 }}>
          {otp.map((v,i)=>(
            <input key={i} ref={refs[i]} maxLength={1} value={v}
              onChange={e=>change(i,e.target.value)} onKeyDown={e=>keydown(i,e)}
              style={{ width:46, height:54, textAlign:"center", fontSize:22, fontWeight:700,
                fontFamily:"Space Mono,monospace", background:"var(--s2)", border:"1px solid var(--b)",
                borderRadius:10, color:"var(--a)", outline:"none" }}
              onFocus={e=>e.target.style.borderColor="var(--a)"}
              onBlur={e=>e.target.style.borderColor="rgba(108,99,255,.18)"} />
          ))}
        </div>
        <Btn style={{ width:"100%", justifyContent:"center" }} disabled={loading}>
          {loading ? <span className="spin"/> : "Verify Email"}
        </Btn>
      </form>
      <div style={{ textAlign:"center", marginTop:16, fontSize:13, color:"var(--t2)" }}>
        Didn't get it? <span style={{ color:"var(--a)", cursor:"pointer", fontWeight:600 }} onClick={resend}>Resend</span>
      </div>
      <div style={{ textAlign:"center", marginTop:10 }}>
        <span style={{ fontSize:12, color:"var(--t3)", cursor:"pointer" }} onClick={()=>go("login")}>← Back to login</span>
      </div>
    </AuthWrap>
  );
}

function ForgotPage({ go }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try { await api("/auth/forgot-password",{method:"POST",body:JSON.stringify({email})}); setSent(true); }
    catch(err) { toast(err.message,"error"); }
    finally { setLoading(false); }
  };

  return (
    <AuthWrap>
      <div style={{ fontSize:20, fontWeight:700, marginBottom:24 }}>Reset Password</div>
      {sent ? (
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>📬</div>
          <div style={{ color:"var(--a3)", fontWeight:600, marginBottom:8 }}>Reset link sent!</div>
          <div style={{ fontSize:13, color:"var(--t2)", marginBottom:20 }}>Check your inbox. Also check backend terminal for the token.</div>
          <Btn variant="secondary" onClick={()=>go("login")}>Back to Login</Btn>
        </div>
      ) : (
        <form onSubmit={submit}>
          <Input label="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          <Btn style={{ width:"100%", justifyContent:"center" }} disabled={loading}>
            {loading ? <span className="spin"/> : "Send Reset Link"}
          </Btn>
          <div style={{ textAlign:"center", marginTop:12 }}>
            <span style={{ fontSize:12, color:"var(--a)", cursor:"pointer" }} onClick={()=>go("login")}>← Back to Login</span>
          </div>
        </form>
      )}
    </AuthWrap>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR + SHELL
// ─────────────────────────────────────────────────────────────────────────────
function Shell({ page, go, user, logout, children }) {
  const isChat = page === "chat";
  const nav = [
    { id:"dashboard", icon:"📚", label:"My Projects" },
    { id:"about",     icon:"✨", label:"About" },
    { id:"contact",   icon:"📬", label:"Contact" },
  ];
  if (user?.role === "admin") nav.push({ id:"admin", icon:"🛡", label:"Admin Panel" });

  const navItem = (item) => ({
    display:"flex", alignItems:"center", gap:10, padding:"9px 12px", borderRadius:10,
    cursor:"pointer", fontSize:13, fontWeight:500, transition:"all .15s", marginBottom:2,
    color: page===item.id ? "var(--a)" : "var(--t2)",
    background: page===item.id ? "rgba(108,99,255,.12)" : "transparent",
    border: page===item.id ? "1px solid rgba(108,99,255,.25)" : "1px solid transparent",
  });

  return (
    <div style={{ display:"flex", height:"100vh", overflow:"hidden" }}>
      {/* Sidebar */}
      <div style={{ width:250, minWidth:250, display:"flex", flexDirection:"column", background:"var(--s1)",
        borderRight:"1px solid var(--b)", overflow:"hidden", position:"relative" }}>
        {/* Logo */}
        <div style={{ padding:"20px 18px", borderBottom:"1px solid var(--b)", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:36, height:36, background:"linear-gradient(135deg,var(--a),var(--a2))",
              borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:18, boxShadow:"0 4px 16px rgba(108,99,255,.35)", flexShrink:0 }}>🎓</div>
            <div>
              <div style={{ fontSize:18, fontWeight:800, background:"linear-gradient(135deg,var(--t),var(--a))",
                WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>StudyAI</div>
              <div style={{ fontSize:9, color:"var(--t3)", fontFamily:"Space Mono,monospace", letterSpacing:1 }}>AI LEARNING PLATFORM</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:"12px 10px", overflowY:"auto" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:1.5, color:"var(--t3)", padding:"8px 12px 6px",
            textTransform:"uppercase", fontFamily:"Space Mono,monospace" }}>Navigation</div>
          {nav.map(item => (
            <div key={item.id} style={navItem(item)} onClick={()=>go(item.id)}>
              <span style={{ fontSize:15 }}>{item.icon}</span>
              {item.label}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div style={{ padding:"12px 10px", borderTop:"1px solid var(--b)", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
            background:"var(--s2)", borderRadius:10, border:"1px solid var(--b)" }}>
            <div style={{ width:32, height:32, background:"linear-gradient(135deg,var(--a),var(--a2))",
              borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:14, fontWeight:700, flexShrink:0, color:"#fff" }}>
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{user?.name}</div>
              <div style={{ fontSize:10, color:"var(--t3)", fontFamily:"Space Mono,monospace" }}>{user?.role}</div>
            </div>
            <button onClick={logout} title="Logout"
              style={{ background:"none", border:"none", cursor:"pointer", color:"var(--t3)", fontSize:16, padding:4 }}>⬡</button>
          </div>
          <div style={{ textAlign:"center", marginTop:8, fontSize:10, color:"var(--t3)", fontFamily:"Space Mono,monospace" }}>
            by Karim Hasabelnaby
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex:1, overflow: isChat?"hidden":"auto", display:"flex", flexDirection:"column", minWidth:0 }}>
        {children}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────
const EMOJIS = ["📚","🧪","⚛️","🧮","🌍","💻","📐","🔬","🎨","📝","🔭","🧬"];

function Dashboard({ go }) {
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [form,     setForm]     = useState({ title:"", description:"" });

  useEffect(()=>{
    api("/projects/").then(d=>setProjects(d.projects)).catch(e=>toast(e.message,"error")).finally(()=>setLoading(false));
  },[]);

  const create = async e => {
    e.preventDefault();
    try {
      const d = await api("/projects/",{method:"POST",body:JSON.stringify(form)});
      setProjects(p=>[d.project,...p]);
      setModal(false); setForm({title:"",description:""});
      toast("Project created! 🚀");
    } catch(e) { toast(e.message,"error"); }
  };

  const del = async (id, ev) => {
    ev.stopPropagation();
    if (!confirm("Delete this project and all its data?")) return;
    try {
      await api(`/projects/${id}`,{method:"DELETE"});
      setProjects(p=>p.filter(x=>x.id!==id));
      toast("Project deleted");
    } catch(e) { toast(e.message,"error"); }
  };

  return (
    <div style={{ flex:1, overflow:"auto" }}>
      {/* Header */}
      <div style={{ padding:"28px 32px 0", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <div style={{ fontSize:26, fontWeight:800, background:"linear-gradient(135deg,var(--t),var(--a))",
            WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>My Projects</div>
          <div style={{ fontSize:13, color:"var(--t2)", marginTop:4 }}>Your AI-powered study subjects</div>
        </div>
        <Btn onClick={()=>setModal(true)}>+ New Project</Btn>
      </div>

      {/* Grid */}
      <div style={{ padding:"24px 32px" }}>
        {loading ? (
          <div style={{ textAlign:"center", padding:60 }}><span className="spin" style={{ width:32, height:32, borderWidth:3 }}/></div>
        ) : projects.length===0 ? (
          <div style={{ textAlign:"center", padding:"80px 20px", color:"var(--t2)" }}>
            <div style={{ fontSize:48, marginBottom:12, opacity:.4 }}>📖</div>
            <div style={{ fontSize:18, fontWeight:700, color:"var(--t)", marginBottom:8 }}>No projects yet</div>
            <div style={{ fontSize:13, marginBottom:20 }}>Create your first study project to get started</div>
            <Btn onClick={()=>setModal(true)}>+ Create Project</Btn>
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))", gap:18 }}>
            {projects.map((p,i)=>(
              <Card key={p.id} onClick={()=>go("project",{project:p})} style={{ animation:`fadeUp .35s ${i*.06}s ease both`, position:"relative", overflow:"hidden" }}>
                <div style={{ position:"absolute", top:0, left:0, right:0, height:2,
                  background:"linear-gradient(90deg,var(--a),var(--a2))", opacity:0, transition:"opacity .2s" }}
                  className="project-top-border"/>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
                  <div style={{ fontSize:26 }}>{EMOJIS[p.id % EMOJIS.length]}</div>
                  <button onClick={e=>del(p.id,e)}
                    style={{ background:"none", border:"none", cursor:"pointer", color:"var(--t3)", fontSize:14, padding:4 }}>🗑</button>
                </div>
                <div style={{ fontSize:16, fontWeight:700, marginBottom:6, color:"var(--t)" }}>{p.title}</div>
                <div style={{ fontSize:13, color:"var(--t2)", lineHeight:1.6, marginBottom:14, minHeight:36 }}>
                  {p.description || "No description"}
                </div>
                <div style={{ display:"flex", gap:16, fontSize:11, color:"var(--t3)", fontFamily:"Space Mono,monospace" }}>
                  <span>📄 {p.file_count} files</span>
                  <span>💬 {p.chat_count} chats</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <Modal title="✨ New Project" onClose={()=>setModal(false)}>
          <form onSubmit={create}>
            <Input label="Subject / Title" placeholder="e.g. Organic Chemistry" value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} required />
            <Textarea label="Description (optional)" placeholder="What topics will you study?" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} />
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <Btn variant="secondary" type="button" onClick={()=>setModal(false)}>Cancel</Btn>
              <Btn type="submit">Create Project</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT PAGE
// ─────────────────────────────────────────────────────────────────────────────
function ProjectPage({ project, go }) {
  const [files,     setFiles]     = useState([]);
  const [chats,     setChats]     = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragging,  setDragging]  = useState(false);
  const fileInput = useRef(null);

  useEffect(()=>{
    api(`/projects/${project.id}`).then(d=>setFiles(d.files)).catch(e=>toast(e.message,"error"));
    api(`/chats/project/${project.id}`).then(d=>setChats(d.chats)).catch(e=>toast(e.message,"error"));
  },[project.id]);

  const upload = async file => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) { toast("Only PDF files allowed","error"); return; }
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res  = await fetch(`${API}/projects/${project.id}/upload`, {
        method:"POST", headers:{ Authorization:`Bearer ${localStorage.getItem("token")}` }, body:fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFiles(p=>[...p, data.file]);
      toast("PDF uploaded & indexed! 📄");
    } catch(e) { toast(e.message,"error"); }
    finally { setUploading(false); }
  };

  const delFile = async id => {
    try { await api(`/projects/${project.id}/files/${id}`,{method:"DELETE"}); setFiles(p=>p.filter(f=>f.id!==id)); toast("File removed"); }
    catch(e) { toast(e.message,"error"); }
  };

  const newChat = async () => {
    try {
      const d = await api(`/chats/project/${project.id}`,{method:"POST",body:JSON.stringify({title:"New Chat"})});
      go("chat",{project, chat:d.chat});
    } catch(e) { toast(e.message,"error"); }
  };

  const zone = { border:`2px dashed ${dragging?"var(--a)":"var(--b)"}`, borderRadius:14, padding:36,
    textAlign:"center", cursor:"pointer", transition:"all .2s", background:dragging?"rgba(108,99,255,.05)":"var(--s2)" };

  return (
    <div style={{ flex:1, overflow:"auto" }}>
      <div style={{ padding:"24px 32px 0", display:"flex", alignItems:"center", gap:12 }}>
        <Btn variant="ghost" size="sm" onClick={()=>go("dashboard")}>← Back</Btn>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:22, fontWeight:800, background:"linear-gradient(135deg,var(--t),var(--a))",
            WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>{project.title}</div>
          <div style={{ fontSize:13, color:"var(--t2)" }}>{project.description || "Study project"}</div>
        </div>
        <Btn onClick={newChat}>💬 New Chat</Btn>
      </div>

      <div style={{ padding:"24px 32px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
        {/* Upload */}
        <div>
          <div style={{ fontSize:14, fontWeight:700, marginBottom:14, color:"var(--t)" }}>📄 Study Materials</div>
          <div style={zone} onClick={()=>fileInput.current?.click()}
            onDragOver={e=>{e.preventDefault();setDragging(true)}}
            onDragLeave={()=>setDragging(false)}
            onDrop={e=>{e.preventDefault();setDragging(false);upload(e.dataTransfer.files[0])}}>
            <input ref={fileInput} type="file" accept=".pdf" style={{display:"none"}} onChange={e=>upload(e.target.files[0])} />
            {uploading ? (
              <>
                <span className="spin" style={{width:32,height:32,borderWidth:3,margin:"0 auto 12px",display:"block"}}/>
                <div style={{fontSize:13,color:"var(--a)"}}>Processing PDF...</div>
              </>
            ) : (
              <>
                <div style={{fontSize:32,marginBottom:10,opacity:.6}}>📤</div>
                <div style={{fontWeight:600,marginBottom:4}}>Drop PDF or click to upload</div>
                <div style={{fontSize:12,color:"var(--t3)"}}>Files are chunked and indexed for AI retrieval</div>
              </>
            )}
          </div>

          <div style={{marginTop:14,display:"flex",flexDirection:"column",gap:8}}>
            {files.map(f=>(
              <div key={f.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",
                background:"var(--s2)",borderRadius:10,border:"1px solid var(--b)"}}>
                <span style={{fontSize:18}}>📄</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.filename}</div>
                  <div style={{fontSize:11,color:"var(--t3)",fontFamily:"Space Mono,monospace"}}>
                    {f.is_processed?"✓ Indexed":"○ Pending"} · {new Date(f.upload_date).toLocaleDateString()}
                  </div>
                </div>
                <button onClick={()=>delFile(f.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--t3)",fontSize:14}}>🗑</button>
              </div>
            ))}
          </div>
        </div>

        {/* Chats */}
        <div>
          <div style={{fontSize:14,fontWeight:700,marginBottom:14,color:"var(--t)"}}>💬 Study Sessions</div>
          {chats.length===0 ? (
            <div style={{textAlign:"center",padding:"48px 20px",color:"var(--t2)"}}>
              <div style={{fontSize:32,marginBottom:8,opacity:.4}}>💬</div>
              <div style={{fontWeight:600,marginBottom:6,color:"var(--t)"}}>No chats yet</div>
              <div style={{fontSize:13,marginBottom:16}}>Start a session to ask questions about your materials</div>
              <Btn size="sm" onClick={newChat}>+ New Chat</Btn>
            </div>
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {chats.map(c=>(
                <Card key={c.id} style={{padding:"14px 18px"}} onClick={()=>go("chat",{project,chat:c})}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:18}}>💬</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:600,fontSize:14,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.title}</div>
                      <div style={{fontSize:11,color:"var(--t3)",fontFamily:"Space Mono,monospace"}}>
                        {c.message_count} messages · {new Date(c.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <span style={{color:"var(--t3)"}}>→</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CHAT PAGE  — 100% inline styles, fully self-contained layout
// ─────────────────────────────────────────────────────────────────────────────
function ChatPage({ project, chat: initChat, go }) {
  const [chats,      setChats]      = useState([]);
  const [active,     setActive]     = useState(initChat);
  const [messages,   setMessages]   = useState([]);
  const [input,      setInput]      = useState("");
  const [sending,    setSending]    = useState(false);
  const [renaming,   setRenaming]   = useState(false);
  const [renameVal,  setRenameVal]  = useState("");
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Load chat list
  useEffect(()=>{
    api(`/chats/project/${project.id}`)
      .then(d=>setChats(d.chats))
      .catch(e=>toast(e.message,"error"));
  },[project.id]);

  // Load messages when active chat changes
  useEffect(()=>{
    if (!active?.id) return;
    api(`/chats/${active.id}`)
      .then(d=>setMessages(d.messages))
      .catch(e=>toast(e.message,"error"));
  },[active?.id]);

  // Scroll to bottom on new messages
  useEffect(()=>{
    bottomRef.current?.scrollIntoView({behavior:"smooth"});
  },[messages, sending]);

  const switchChat = c => { setActive(c); setMessages([]); };

  const newChat = async () => {
    try {
      const d = await api(`/chats/project/${project.id}`,{method:"POST",body:JSON.stringify({title:"New Chat"})});
      setChats(p=>[d.chat,...p]);
      switchChat(d.chat);
    } catch(e) { toast(e.message,"error"); }
  };

  const send = async e => {
    e.preventDefault();
    const q = input.trim();
    if (!q || sending || !active) return;
    setInput(""); setSending(true);

    const tmp = {id:`tmp-${Date.now()}`, role:"user", content:q, timestamp:new Date().toISOString()};
    setMessages(p=>[...p, tmp]);

    try {
      const d = await api(`/chats/${active.id}/message`,{method:"POST",body:JSON.stringify({message:q})});
      setMessages(p=>[...p.filter(m=>m.id!==tmp.id), tmp, d.message]);
      // auto-rename
      if (active.title==="New Chat") {
        const t = q.slice(0,55);
        setActive(c=>({...c,title:t}));
        setChats(p=>p.map(c=>c.id===active.id?{...c,title:t}:c));
      }
    } catch(e) {
      toast(e.message,"error");
      setMessages(p=>p.filter(m=>m.id!==tmp.id));
    } finally { setSending(false); inputRef.current?.focus(); }
  };

  const clear = async () => {
    if (!confirm("Clear all messages?")) return;
    try { await api(`/chats/${active.id}/clear`,{method:"POST"}); setMessages([]); toast("Chat cleared"); }
    catch(e) { toast(e.message,"error"); }
  };

  const doRename = async () => {
    if (!renameVal.trim()) { setRenaming(false); return; }
    try {
      await api(`/chats/${active.id}`,{method:"PUT",body:JSON.stringify({title:renameVal})});
      setActive(c=>({...c,title:renameVal}));
      setChats(p=>p.map(c=>c.id===active.id?{...c,title:renameVal}:c));
      setRenaming(false); toast("Renamed!");
    } catch(e) { toast(e.message,"error"); }
  };

  const delChat = async id => {
    try {
      await api(`/chats/${id}`,{method:"DELETE"});
      const remaining = chats.filter(c=>c.id!==id);
      setChats(remaining);
      if (active?.id===id) { setActive(remaining[0]||null); setMessages([]); }
      toast("Chat deleted");
    } catch(e) { toast(e.message,"error"); }
  };

  const fmt = txt => txt
    .replace(/```([\s\S]*?)```/g, (_,c)=>`<pre style="background:#0a0a16;border-radius:8px;padding:12px;overflow-x:auto;margin:8px 0;font-size:12px;font-family:monospace">${c}</pre>`)
    .replace(/`([^`]+)`/g, '<code style="background:rgba(0,0,0,.35);padding:2px 6px;border-radius:4px;font-size:12px;font-family:monospace">$1</code>')
    .replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>")
    .replace(/\*(.*?)\*/g,"<em>$1</em>")
    .replace(/\n/g,"<br/>");

  return (
    <div style={{display:"flex",height:"100vh",width:"100%",overflow:"hidden",background:"var(--bg)"}}>

      {/* ── Chat Sidebar ─────────────────────────────────────── */}
      <div style={{width:230,minWidth:230,display:"flex",flexDirection:"column",background:"var(--s2)",borderRight:"1px solid var(--b)",overflow:"hidden"}}>
        <div style={{padding:"12px 10px",borderBottom:"1px solid var(--b)",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <Btn variant="ghost" size="sm" onClick={()=>go("project",{project})} style={{fontSize:12,padding:"5px 8px"}}>← Back</Btn>
          <Btn size="sm" onClick={newChat} style={{padding:"5px 10px",fontSize:12}}>+ New</Btn>
        </div>
        <div style={{padding:"8px 12px 4px",fontSize:9,fontWeight:700,letterSpacing:1.5,color:"var(--t3)",textTransform:"uppercase",fontFamily:"Space Mono,monospace",flexShrink:0}}>
          {project.title}
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"6px 8px",display:"flex",flexDirection:"column",gap:2}}>
          {chats.length===0 && <div style={{fontSize:12,color:"var(--t3)",textAlign:"center",padding:20}}>No chats yet</div>}
          {chats.map(c=>(
            <div key={c.id}
              style={{display:"flex",alignItems:"center",gap:6,padding:"8px 10px",borderRadius:8,cursor:"pointer",fontSize:12,
                color:active?.id===c.id?"var(--a)":"var(--t2)",
                background:active?.id===c.id?"rgba(108,99,255,.12)":"transparent",
                border:active?.id===c.id?"1px solid rgba(108,99,255,.25)":"1px solid transparent",transition:"all .15s"}}
              onClick={()=>switchChat(c)}>
              <span style={{fontSize:13,flexShrink:0}}>💬</span>
              <span style={{flex:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.title}</span>
              <button onClick={e=>{e.stopPropagation();delChat(c.id)}}
                style={{background:"none",border:"none",cursor:"pointer",color:"var(--t3)",fontSize:12,padding:2,flexShrink:0,opacity:.6}}>✕</button>
            </div>
          ))}
        </div>
      </div>

      {/* ── Main Chat Area ───────────────────────────────────── */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",minWidth:0}}>

        {/* Header */}
        <div style={{display:"flex",alignItems:"center",gap:10,padding:"12px 20px",borderBottom:"1px solid var(--b)",background:"var(--s1)",flexShrink:0}}>
          <span style={{fontSize:18}}>💬</span>
          {renaming ? (
            <input value={renameVal} onChange={e=>setRenameVal(e.target.value)} autoFocus
              onKeyDown={e=>{if(e.key==="Enter")doRename();if(e.key==="Escape")setRenaming(false)}}
              style={{flex:1,background:"var(--s2)",border:"1px solid var(--a)",borderRadius:8,padding:"4px 10px",color:"var(--t)",fontFamily:"Outfit",fontSize:14,outline:"none"}}/>
          ) : (
            <div style={{flex:1,fontWeight:700,fontSize:14,color:"var(--t)",cursor:"pointer",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}
              title="Click to rename" onClick={()=>{setRenameVal(active?.title||"");setRenaming(true)}}>
              {active?.title||"Chat"}
            </div>
          )}
          <button onClick={clear} title="Clear chat" style={{background:"none",border:"none",cursor:"pointer",fontSize:16,color:"var(--t3)"}}>🗑</button>
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:"auto",padding:"20px 24px",display:"flex",flexDirection:"column",gap:18}}>
          {messages.length===0&&!sending&&(
            <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",color:"var(--t2)",padding:"40px 20px"}}>
              <div style={{fontSize:52,marginBottom:16,animation:"float 3s ease-in-out infinite"}}>🤖</div>
              <div style={{fontSize:18,fontWeight:700,color:"var(--t)",marginBottom:8}}>I'm your AI Tutor</div>
              <div style={{fontSize:13,maxWidth:360,lineHeight:1.7}}>Ask me anything about your uploaded materials. I'll explain concepts clearly with examples.</div>
              <div style={{marginTop:14,fontSize:11,color:"var(--t3)",fontFamily:"Space Mono,monospace"}}>Project: {project.title}</div>
            </div>
          )}

          {messages.map((m,i)=>{
            const isUser = m.role==="user";
            return (
              <div key={m.id||i} style={{display:"flex",gap:10,flexDirection:isUser?"row-reverse":"row",animation:"fadeUp .3s ease"}}>
                <div style={{width:30,height:30,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,flexShrink:0,
                  background:isUser?"linear-gradient(135deg,#00d4aa,#00a080)":"linear-gradient(135deg,var(--a),var(--a2))"}}>
                  {isUser?"👤":"🤖"}
                </div>
                <div style={{maxWidth:"70%"}}>
                  <div style={{padding:"11px 15px",borderRadius:isUser?"16px 4px 16px 16px":"4px 16px 16px 16px",fontSize:14,lineHeight:1.7,
                    background:isUser?"linear-gradient(135deg,var(--a),#8b83ff)":"var(--s2)",
                    border:isUser?"none":"1px solid var(--b)",color:isUser?"#fff":"var(--t)"}}
                    dangerouslySetInnerHTML={{__html:fmt(m.content)}}/>
                  <div style={{fontSize:10,color:"var(--t3)",marginTop:4,fontFamily:"Space Mono,monospace",textAlign:isUser?"right":"left"}}>
                    {new Date(m.timestamp).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}
                  </div>
                </div>
              </div>
            );
          })}

          {sending&&(
            <div style={{display:"flex",gap:10}}>
              <div style={{width:30,height:30,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,
                background:"linear-gradient(135deg,var(--a),var(--a2))",flexShrink:0}}>🤖</div>
              <div style={{display:"flex",gap:5,alignItems:"center",padding:"11px 15px",background:"var(--s2)",border:"1px solid var(--b)",borderRadius:"4px 16px 16px 16px"}}>
                {[0,1,2].map(i=><div key={i} style={{width:7,height:7,background:"var(--a)",borderRadius:"50%",animation:`typing 1.2s ease-in-out ${i*.2}s infinite`}}/>)}
              </div>
            </div>
          )}

          <div ref={bottomRef}/>
        </div>

        {/* Input */}
        <div style={{padding:"14px 20px",borderTop:"1px solid var(--b)",background:"var(--s1)",flexShrink:0}}>
          <form onSubmit={send}>
            <div style={{display:"flex",gap:10,alignItems:"flex-end",background:"var(--s2)",border:"1px solid var(--b)",borderRadius:14,padding:"10px 14px",
              transition:"border-color .2s"}}
              onFocus={e=>e.currentTarget.style.borderColor="var(--a)"}
              onBlur={e=>e.currentTarget.style.borderColor="rgba(108,99,255,.18)"}>
              <textarea ref={inputRef} rows={1} placeholder="Ask anything about your study material..."
                value={input} onChange={e=>setInput(e.target.value)}
                onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send(e);}}}
                style={{flex:1,background:"none",border:"none",outline:"none",fontFamily:"Outfit,sans-serif",fontSize:14,color:"var(--t)",resize:"none",lineHeight:1.5,maxHeight:130}}/>
              <button type="submit" disabled={sending||!input.trim()}
                style={{width:36,height:36,background:sending||!input.trim()?"rgba(108,99,255,.25)":"linear-gradient(135deg,var(--a),#8b83ff)",
                  border:"none",borderRadius:10,cursor:sending||!input.trim()?"not-allowed":"pointer",
                  display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",flexShrink:0,transition:"all .2s",fontSize:16}}>
                {sending ? <span className="spin" style={{width:16,height:16,borderWidth:2}}/> : "➤"}
              </button>
            </div>
          </form>
          <div style={{textAlign:"center",marginTop:8,fontSize:10,color:"var(--t3)",fontFamily:"Space Mono,monospace"}}>
            Shift+Enter for newline · Powered by LLaMA 3.2
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN PANEL
// ─────────────────────────────────────────────────────────────────────────────
function AdminPanel({ go }) {
  const [tab,  setTab]  = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [projs, setProjs] = useState([]);
  const [sForm, setSForm] = useState({});

  useEffect(()=>{
    api("/admin/dashboard").then(d=>setStats(d.stats)).catch(()=>{});
    api("/admin/users").then(d=>setUsers(d.users)).catch(()=>{});
    api("/admin/projects").then(d=>setProjs(d.projects)).catch(()=>{});
    api("/settings/").then(d=>setSForm(d.settings)).catch(()=>{});
  },[]);

  const blockUser  = async id => { try { const d=await api(`/admin/users/${id}/block`,{method:"POST"}); setUsers(p=>p.map(u=>u.id===id?d.user:u)); toast(d.user.is_blocked?"Blocked":"Unblocked"); } catch(e){toast(e.message,"error");} };
  const toggleProj = async id => { try { const d=await api(`/admin/projects/${id}/toggle`,{method:"POST"}); setProjs(p=>p.map(x=>x.id===id?d.project:x)); toast(d.project.is_active?"Enabled":"Disabled"); } catch(e){toast(e.message,"error");} };
  const saveSettings = async () => { try { await api("/settings/",{method:"PUT",body:JSON.stringify(sForm)}); toast("Settings saved!"); } catch(e){toast(e.message,"error");} };

  const tabs = [{id:"dashboard",label:"📊 Dashboard"},{id:"users",label:"👥 Users"},{id:"projects",label:"📁 Projects"},{id:"settings",label:"⚙️ Settings"}];

  const th = { padding:"10px 16px", fontSize:11, fontWeight:700, color:"var(--t3)", letterSpacing:1, textTransform:"uppercase", borderBottom:"1px solid var(--b)", fontFamily:"Space Mono,monospace", textAlign:"left" };
  const td = { padding:"13px 16px", fontSize:13, borderBottom:"1px solid rgba(255,255,255,.04)" };

  return (
    <div style={{flex:1,overflow:"auto"}}>
      <div style={{padding:"24px 32px 0"}}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:20}}>
          <Btn variant="ghost" size="sm" onClick={()=>go("dashboard")}>← Dashboard</Btn>
          <div>
            <div style={{fontSize:22,fontWeight:800,background:"linear-gradient(135deg,var(--t),var(--a))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Admin Panel</div>
            <div style={{fontSize:13,color:"var(--t2)"}}>Manage users, projects & settings</div>
          </div>
          <Badge color="purple">ADMIN</Badge>
        </div>
        <div style={{display:"flex",gap:4,borderBottom:"1px solid var(--b)"}}>
          {tabs.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{background:"none",border:"none",cursor:"pointer",padding:"8px 14px",fontSize:13,fontWeight:600,fontFamily:"Outfit,sans-serif",
                color:tab===t.id?"var(--a)":"var(--t2)",borderBottom:tab===t.id?"2px solid var(--a)":"2px solid transparent",transition:"all .15s"}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{padding:"24px 32px"}}>
        {tab==="dashboard" && stats && (
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16}}>
            {[["👥","Total Users",stats.total_users,"var(--a)"],["📁","Projects",stats.total_projects,"var(--a3)"],
              ["✅","Active Users",stats.active_users,"var(--a2)"],["✉️","Verified",stats.verified_users,"var(--a3)"]].map(([ic,lb,val,c])=>(
              <Card key={lb} style={{display:"flex",alignItems:"center",gap:14}}>
                <div style={{width:44,height:44,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,background:`${c}22`,flexShrink:0}}>{ic}</div>
                <div><div style={{fontSize:28,fontWeight:800,color:c,lineHeight:1}}>{val}</div><div style={{fontSize:12,color:"var(--t2)",marginTop:2}}>{lb}</div></div>
              </Card>
            ))}
          </div>
        )}

        {tab==="users" && (
          <Card style={{padding:0,overflow:"hidden"}}>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr><th style={th}>Name</th><th style={th}>Email</th><th style={th}>Role</th><th style={th}>Status</th><th style={th}>Actions</th></tr></thead>
              <tbody>{users.map(u=>(
                <tr key={u.id}>
                  <td style={td}><div style={{fontWeight:600}}>{u.name}</div></td>
                  <td style={{...td,color:"var(--t2)"}}>{u.email}</td>
                  <td style={td}><Badge color={u.role==="admin"?"purple":"green"}>{u.role}</Badge></td>
                  <td style={td}><Badge color={u.is_blocked?"red":"green"}>{u.is_blocked?"Blocked":"Active"}</Badge></td>
                  <td style={td}>{u.role!=="admin"&&<Btn size="sm" variant={u.is_blocked?"secondary":"danger"} onClick={()=>blockUser(u.id)}>{u.is_blocked?"Unblock":"Block"}</Btn>}</td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        )}

        {tab==="projects" && (
          <Card style={{padding:0,overflow:"hidden"}}>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr><th style={th}>Project</th><th style={th}>Owner</th><th style={th}>Status</th><th style={th}>Actions</th></tr></thead>
              <tbody>{projs.map(p=>(
                <tr key={p.id}>
                  <td style={td}><div style={{fontWeight:600}}>{p.title}</div><div style={{fontSize:11,color:"var(--t3)"}}>{p.file_count} files · {p.chat_count} chats</div></td>
                  <td style={{...td,color:"var(--t2)"}}>{p.owner_name}</td>
                  <td style={td}><Badge color={p.is_active?"green":"red"}>{p.is_active?"Active":"Disabled"}</Badge></td>
                  <td style={td}><Btn size="sm" variant={p.is_active?"danger":"secondary"} onClick={()=>toggleProj(p.id)}>{p.is_active?"Disable":"Enable"}</Btn></td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        )}

        {tab==="settings" && (
          <div style={{maxWidth:620}}>
            <Card>
              <div style={{fontSize:15,fontWeight:700,marginBottom:20}}>⚙️ Platform Settings</div>
              {[["about_title","About Page Title"],["about_text","About Page Text",true],["contact_email","Contact Email"],["contact_whatsapp","WhatsApp"],["contact_linkedin","LinkedIn URL"]].map(([k,l,ta])=>(
                <div key={k}>
                  {ta
                    ? <Textarea label={l} value={sForm[k]||""} onChange={e=>setSForm(p=>({...p,[k]:e.target.value}))}/>
                    : <Input label={l} value={sForm[k]||""} onChange={e=>setSForm(p=>({...p,[k]:e.target.value}))}/>}
                </div>
              ))}
              <div style={{height:1,background:"var(--b)",margin:"8px 0 20px"}}/>
              <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>🔒 Feature Toggles</div>
              {[["feature_create_project","Create Project"],["feature_use_chat","AI Chat"]].map(([k,l])=>(
                <div key={k} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:"var(--s2)",borderRadius:10,border:"1px solid var(--b)",marginBottom:8}}>
                  <span style={{fontSize:14,fontWeight:500}}>{l}</span>
                  <Btn size="sm" variant={sForm[k]!=="false"?"primary":"secondary"} onClick={()=>setSForm(p=>({...p,[k]:p[k]==="false"?"true":"false"}))}>
                    {sForm[k]!=="false"?"✓ Enabled":"✕ Disabled"}
                  </Btn>
                </div>
              ))}
              <div style={{marginTop:20}}><Btn onClick={saveSettings}>Save Settings</Btn></div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ABOUT & CONTACT
// ─────────────────────────────────────────────────────────────────────────────
function AboutPage() {
  const [s, setS] = useState({});
  useEffect(()=>{ api("/settings/").then(d=>setS(d.settings)).catch(()=>{}); },[]);
  return (
    <div style={{flex:1,overflow:"auto",padding:"28px 32px"}}>
      <div style={{fontSize:22,fontWeight:800,marginBottom:20,background:"linear-gradient(135deg,var(--t),var(--a))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>About StudyAI</div>
      <div style={{maxWidth:680,display:"flex",flexDirection:"column",gap:20}}>
        <Card>
          <div style={{fontSize:36,marginBottom:14}}>🎓</div>
          <div style={{fontSize:20,fontWeight:800,marginBottom:12,background:"linear-gradient(135deg,var(--t),var(--a))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{s.about_title||"About StudyAI"}</div>
          <div style={{fontSize:14,color:"var(--t2)",lineHeight:1.8}}>{s.about_text}</div>
        </Card>
        <Card style={{background:"linear-gradient(135deg,rgba(108,99,255,.08),rgba(255,107,157,.05))",border:"1px solid rgba(108,99,255,.25)"}}>
          <div style={{fontSize:11,color:"var(--t3)",fontFamily:"Space Mono,monospace",letterSpacing:1,marginBottom:6}}>CREATED BY</div>
          <div style={{fontSize:24,fontWeight:800,marginBottom:4}}>Karim Hasabelnaby</div>
          <div style={{fontSize:13,color:"var(--t2)"}}>AI-Powered Learning Platform Developer</div>
        </Card>
      </div>
    </div>
  );
}

function ContactPage() {
  const [f,   setF]   = useState({name:"",email:"",message:""});
  const [s,   setS]   = useState({});
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  useEffect(()=>{ api("/settings/").then(d=>setS(d.settings)).catch(()=>{}); },[]);

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try { await api("/contact/",{method:"POST",body:JSON.stringify(f)}); setSent(true); }
    catch(e) { toast(e.message,"error"); }
    finally { setLoading(false); }
  };

  return (
    <div style={{flex:1,overflow:"auto",padding:"28px 32px"}}>
      <div style={{fontSize:22,fontWeight:800,marginBottom:20,background:"linear-gradient(135deg,var(--t),var(--a))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Contact Us</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24,maxWidth:780}}>
        <Card>
          {sent ? (
            <div style={{textAlign:"center",padding:"20px 0"}}>
              <div style={{fontSize:44,marginBottom:12}}>🎉</div>
              <div style={{fontSize:18,fontWeight:700,marginBottom:8}}>Message Sent!</div>
              <div style={{fontSize:13,color:"var(--t2)",marginBottom:20}}>We'll get back to you soon.</div>
              <Btn variant="secondary" onClick={()=>setSent(false)}>Send Another</Btn>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div style={{fontSize:15,fontWeight:700,marginBottom:18}}>📬 Send a Message</div>
              <Input label="Name" value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))} required />
              <Input label="Email" type="email" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))} required />
              <Textarea label="Message" value={f.message} onChange={e=>setF(p=>({...p,message:e.target.value}))} required />
              <Btn style={{width:"100%",justifyContent:"center"}} disabled={loading}>{loading?<span className="spin"/>:"Send Message"}</Btn>
            </form>
          )}
        </Card>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {[["📧","Email",s.contact_email,false],["📱","WhatsApp",s.contact_whatsapp,false],["💼","LinkedIn",s.contact_linkedin,true]].map(([ic,lb,val,link])=>(
            <Card key={lb} style={{display:"flex",gap:14,alignItems:"center"}}>
              <div style={{width:44,height:44,background:"var(--s2)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{ic}</div>
              <div>
                <div style={{fontSize:10,color:"var(--t3)",fontWeight:700,letterSpacing:1,textTransform:"uppercase",fontFamily:"Space Mono,monospace"}}>{lb}</div>
                <div style={{fontSize:13,marginTop:2,color:"var(--a)"}}>{link?<a href={val} target="_blank" style={{color:"var(--a)"}}>{val}</a>:val}</div>
              </div>
            </Card>
          ))}
          <Card style={{background:"linear-gradient(135deg,rgba(108,99,255,.08),rgba(255,107,157,.05))",border:"1px solid rgba(108,99,255,.2)"}}>
            <div style={{fontSize:10,color:"var(--t3)",fontFamily:"Space Mono,monospace",marginBottom:4}}>Built by</div>
            <div style={{fontWeight:800,fontSize:16}}>Karim Hasabelnaby</div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  injectCSS();
  const [user,  setUser]  = useState(null);
  const [page,  setPage]  = useState("login");
  const [data,  setData]  = useState({});
  const [ready, setReady] = useState(false);

  useEffect(()=>{
    const token = localStorage.getItem("token");
    const saved = localStorage.getItem("user");
    if (token && saved) { setUser(JSON.parse(saved)); setPage("dashboard"); }
    setReady(true);
  },[]);

  const login = (token, u) => { localStorage.setItem("token",token); localStorage.setItem("user",JSON.stringify(u)); setUser(u); setPage("dashboard"); };
  const logout = () => { localStorage.clear(); setUser(null); setPage("login"); };
  const go = (p, d={}) => { setPage(p); setData(d); };

  if (!ready) return null;

  const auth = { user, login, logout };

  if (!user) return (
    <AuthCtx.Provider value={auth}>
      {page==="login"    && <LoginPage    go={go}/>}
      {page==="register" && <RegisterPage go={go}/>}
      {page==="verify"   && <VerifyPage   go={go} email={data.email}/>}
      {page==="forgot"   && <ForgotPage   go={go}/>}
      <Toast/>
    </AuthCtx.Provider>
  );

  const renderPage = () => {
    switch(page){
      case "dashboard": return <Dashboard go={go}/>;
      case "project":   return <ProjectPage project={data.project} go={go}/>;
      case "chat":      return <ChatPage project={data.project} chat={data.chat} go={go}/>;
      case "admin":     return <AdminPanel go={go}/>;
      case "about":     return <AboutPage/>;
      case "contact":   return <ContactPage/>;
      default:          return <Dashboard go={go}/>;
    }
  };

  return (
    <AuthCtx.Provider value={auth}>
      <Shell page={page} go={go} user={user} logout={logout}>
        {renderPage()}
      </Shell>
      <Toast/>
    </AuthCtx.Provider>
  );
}
