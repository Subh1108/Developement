import { useEffect, useState } from "react";
import { api } from "./api.js";
import { Icon, code } from "./ui.jsx";
import { Auth, List, NewTicket, Detail } from "./screens.jsx";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [me, setMe] = useState(null);
  const [route, setRoute] = useState(location.hash.slice(1) || "list");
  const [error, setError] = useState("");

  useEffect(() => {
    const f = () => setRoute(location.hash.slice(1) || "list");
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    location.hash = "";
    setToken(null); setMe(null);
  };
  // every protected call goes through this; 401 = token expired
  const call = async (path, method, body) => {
    try { return await api(path, method, body, token); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  };
  useEffect(() => {
    if (token) { setError(""); call("/me").then(setMe).catch((e) => setError(e.message)); }
  }, [token]);

  if (!token) return <Auth onLogin={(t) => { localStorage.setItem("token", t); setToken(t); }} />;
  if (!me) return <p className="state">{error || "Loading your workspace…"} <button className="link" onClick={logout}>Sign out</button></p>;

  const staff = me.role !== "user";
  const id = route.startsWith("t/") ? Number(route.slice(2)) : null;
  const isNew = route === "new" && !staff;
  const home = staff ? "Ticket queue" : "My tickets";
  const nav = (to, icon, text, on) => (
    <a className={on ? "nav on" : "nav"} href={"#" + to}><Icon n={icon} />{text}</a>
  );

  return (
    <div className="shell">
      <aside>
        <div className="brand"><span className="logo"><Icon n="ticket" /></span>
          <div><b>Smart Helpdesk</b><small>CAMPUS SUPPORT</small></div></div>
        <div className="section">{staff ? "STAFF" : "STUDENT"} WORKSPACE</div>
        {nav("list", staff ? "queue" : "ticket", home, !isNew)}
        {!staff && nav("new", "plus", "New ticket", isNew)}
        <div className="user"><b>{me.name || me.email}</b>
          <span>{staff ? "Support agent" : "Student account"}</span>
          <button onClick={logout}><Icon n="out" />Sign out</button></div>
      </aside>
      <div className="content">
        <header>
          <div className="crumbs">
            {isNew || id ? <><a href="#list">{home}</a><Icon n="right" /><b>{id ? code(id) : "New ticket"}</b></> : home}
          </div>
          <span className="pill">{staff ? "Staff workspace" : "Student portal"}</span>
        </header>
        <main>
          {id ? <Detail key={id} id={id} call={call} staff={staff} />
            : isNew ? <NewTicket call={call} />
            : <List call={call} staff={staff} />}
        </main>
      </div>
    </div>
  );
}
