import { useEffect, useState } from "react";
import { api } from "./api.js";
import { Icon, Badge, LABEL, code, date } from "./ui.jsx";

const Heading = ({ eyebrow, title, sub, children }) => (
  <div className="heading">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>
    {children}
  </div>
);
const Err = ({ text }) => text ? <p className="error" role="alert">{text}</p> : null;

export function Auth({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (signup) await api("/register", "POST", f);
      onLogin((await api("/login", "POST", f)).access_token);
    } catch (x) { setError(x.message); setBusy(false); }
  };
  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <div className="eyebrow">SMART HELPDESK</div>
        <h2>{signup ? "Create your account" : "Sign in"}</h2>
        {signup && <label>Name<input required value={f.name} onChange={set("name")} /></label>}
        <label>Email<input type="email" required value={f.email} onChange={set("email")} /></label>
        <label>Password<input type="password" required minLength="8" value={f.password} onChange={set("password")} /></label>
        <Err text={error} />
        <button className="btn" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
        <button type="button" className="link" onClick={() => { setSignup(!signup); setError(""); }}>
          {signup ? "Already registered? Sign in" : "New student? Create an account"}</button>
      </form>
    </div>
  );
}

export function List({ call, staff }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => { call("/tickets").then(setRows).catch((e) => setError(e.message)); }, []);
  if (error) return <Err text={error} />;
  if (!rows) return <p className="state">Loading tickets…</p>;
  const all = [...rows].reverse();
  const shown = all.filter((t) => (!status || t.status === status) &&
    `${code(t.id)} ${t.title} ${t.student}`.toLowerCase().includes(q.toLowerCase()));
  const icons = { open: "ticket", in_progress: "clock", resolved: "check" };
  return (
    <>
      <Heading eyebrow={staff ? "STAFF WORKSPACE" : "STUDENT PORTAL"}
        title={staff ? "Ticket queue" : "My tickets"}
        sub={staff ? "Review student requests and keep their ticket statuses up to date."
          : "Submit a request and track its status in one place."}>
        {!staff && <a className="btn" href="#new"><Icon n="plus" />New ticket</a>}
      </Heading>
      <div className="stats">
        {Object.keys(LABEL).map((s) => (
          <div className="card stat" key={s}>
            <span className={`tile ${s}`}><Icon n={icons[s]} /></span>
            <div>{LABEL[s]}<strong>{String(rows.filter((t) => t.status === s).length).padStart(2, "0")}</strong></div>
          </div>
        ))}
      </div>
      <div className="card table">
        <div className="toolbar">
          <div><h2>{staff ? "All requests" : "Your requests"}</h2><span>{rows.length} tickets</span></div>
          <div className="filters">
            <div className="search"><Icon n="search" /><input placeholder="Search tickets" aria-label="Search tickets" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Ticket ID</th><th>Title</th>{staff && <th>Student</th>}<th>Status</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id} onClick={() => (location.hash = "t/" + t.id)}>
                  <td><a href={"#t/" + t.id}>{code(t.id)}</a></td><td className="title">{t.title}</td>
                  {staff && <td>{t.student}</td>}
                  <td><Badge s={t.status} /></td><td>{date(t.created_at)}</td><td><Icon n="right" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && <p className="state">{rows.length ? "No tickets match your search." : "No tickets yet."}</p>}
        <div className="foot">Showing {shown.length} of {rows.length} tickets</div>
      </div>
    </>
  );
}

export function NewTicket({ call }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await call("/tickets", "POST", { title, description }); location.hash = "list"; }
    catch (x) { setError(x.message); setBusy(false); }
  };
  return (
    <>
      <a className="back" href="#list"><Icon n="left" />Back to my tickets</a>
      <Heading eyebrow="STUDENT PORTAL" title="New ticket" sub="Tell campus support what you need help with." />
      <div className="columns">
        <form className="card pad" onSubmit={submit}>
          <h2>Request details</h2><small>Both fields are required.</small>
          <label>Title *<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Example: Campus Wi-Fi keeps disconnecting" /></label>
          <label>Description *<textarea required rows="6" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe what happened, where it happened, and what you’ve already tried." /></label>
          <Err text={error} />
          <div className="actions"><a className="btn ghost" href="#list">Cancel</a>
            <button className="btn" disabled={busy}>{busy ? "Submitting…" : "Submit ticket"}</button></div>
        </form>
        <div className="help">
          <h3><Icon n="info" />Help us troubleshoot</h3>
          {["Include the service, device, or location affected.",
            "Describe the steps that led to the issue and any error you saw.",
            "Never include passwords or one-time codes."].map((x) => <p key={x}><Icon n="check" />{x}</p>)}
        </div>
      </div>
    </>
  );
}

const NOTE = { open: "Your request is waiting for a support agent.",
  in_progress: "A support agent is reviewing your request.", resolved: "This request is closed." };
const STEPS = [["open", "Ticket received"], ["in_progress", "Being reviewed"], ["resolved", "Request closed"]];

export function Detail({ id, call, staff }) {
  const [t, setT] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    call("/tickets/" + id).then((d) => { setT(d); setStatus(d.status); }).catch((e) => setError(e.message));
  }, []);
  if (!t) return error ? <Err text={error} /> : <p className="state">Loading ticket…</p>;
  const save = async () => {
    setError(""); setMsg("");
    try { const d = await call("/tickets/" + id, "PATCH", { status }); setT({ ...t, status: d.status }); setMsg("Status saved"); }
    catch (e) { setError(e.message); }
  };
  const remove = async () => {
    if (!confirm("Delete this ticket?")) return;
    try { await call("/tickets/" + id, "DELETE"); location.hash = "list"; }
    catch (e) { setError(e.message); }
  };
  const step = STEPS.findIndex(([s]) => s === t.status);
  const info = [["Ticket ID", code(t.id)], [staff ? "Student" : "Submitted by", t.student], ["Created", date(t.created_at)]];
  return (
    <>
      <a className="back" href="#list"><Icon n="left" />Back to {staff ? "ticket queue" : "my tickets"}</a>
      <Heading eyebrow={"TICKET " + code(t.id)} title={t.title}
        sub={`Submitted ${staff ? `by ${t.student} on ` : ""}${date(t.created_at)}`}><Badge s={t.status} /></Heading>
      <Err text={error} />
      <div className="columns">
        <div className="stack">
          <div className="card pad"><h2>Description</h2><p className="desc">{t.description}</p></div>
          {!staff && <div className="card pad"><h2>Ticket progress</h2><small>Follow the status of your request.</small>
            <div className="steps">{STEPS.map(([s, note], i) => (
              <div key={s} className={i <= step ? "done" : ""}>
                <b><Icon n={s === "in_progress" ? "clock" : "check"} />{LABEL[s]}</b><small>{note}</small></div>
            ))}</div></div>}
        </div>
        <div className="stack">
          <div className="card side">
            {staff ? <><h3>Update status</h3>
              <label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setMsg(""); }}>
                {Object.entries(LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <small>Students can see the updated status on their ticket.</small>
              <button className="btn wide" onClick={save}>Save status</button>
              <small role="status">{msg}</small></>
              : <><h3>Current status</h3><Badge s={t.status} /><p><small>{NOTE[t.status]}</small></p></>}
          </div>
          <div className="card side"><h3>Ticket information</h3>
            {info.map(([k, v]) => <div className="row" key={k}><span>{k}</span><b>{v}</b></div>)}</div>
          {!staff && <button className="link danger" onClick={remove}>Delete ticket</button>}
        </div>
      </div>
    </>
  );
}
