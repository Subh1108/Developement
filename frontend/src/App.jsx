import { useState } from "react";
import { api } from "./api";

export default function App() {
  const [email, setEmail] = useState("rahul@test.com");
  const [password, setPassword] = useState("rahul12345");
  const [tickets, setTickets] = useState(null);
  const [error, setError] = useState("");

  async function login(e) {
    e.preventDefault();
    try {
      const { access_token } = await api("/login", "POST", { email, password });
      setTickets(await api("/tickets", "GET", null, access_token));
    } catch (err) {
      setError(err.message);
    }
  }

  if (!tickets) {
    return (
      <form onSubmit={login}>
        <h1>Smart Helpdesk</h1>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button>Sign in</button>
        <p>{error}</p>
      </form>
    );
  }

  return (
    <main>
      <h1>My tickets ({tickets.length})</h1>
      <ul>{tickets.map((t) => <li key={t.id}>{t.title} - {t.status}</li>)}</ul>
    </main>
  );
}