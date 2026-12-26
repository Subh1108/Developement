const paths = {
  ticket: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM9 10h6M9 14h6",
  plus: "M12 5v14M5 12h14",
  queue: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5",
  out: "M10 4H4v16h6M9 12h11M16 8l4 4-4 4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2",
  check: "M5 12l4 4L19 7",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4",
  right: "M9 5l7 7-7 7",
  left: "M19 12H5M11 6l-6 6 6 6",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v6M12 7.5v.5",
};
export const Icon = ({ n }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[n]} /></svg>
);
export const LABEL = { open: "Open", in_progress: "In progress", resolved: "Resolved" };
export const Badge = ({ s }) => <span className={`badge ${s}`}>{LABEL[s]}</span>;
export const code = (id) => `#HD-${1000 + id}`;
export const date = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
