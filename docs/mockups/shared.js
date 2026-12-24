// Sample data and chart helpers shared by the three mockups. Everything here is made up.
const TODAY = "2026-12-23";
const STAGES = [
  { id: "New", color: "#06D6A0" }, { id: "Qualified", color: "#FFC145" }, { id: "Proposal", color: "#F78C6B" },
  { id: "Negotiation", color: "#118AB2" }, { id: "Won", color: "#073B4C" }, { id: "Lost", color: "#CDD8DB" },
];
const OPEN = ["New", "Qualified", "Proposal", "Negotiation"];
const deal = (stage, name, org, value, prob, close, reached) => ({ stage, name, org, value, prob, close, reached });
const DEALS = [
  deal("New", "Warehouse tracking rollout", "Kestrel Logistics", 42000, 10, "2027-03-12"),
  deal("New", "Patient booking portal", "Juniper Health", 56000, 10, "2027-03-24"),
  deal("New", "Fleet service plan", "Summit Cycle Co", 12000, 20, "2027-02-18"),
  deal("New", "Menu and signage refresh", "Fennel Street Bakery", 8500, 10, "2027-02-26"),
  deal("Qualified", "Case archive move", "Alder Legal", 24000, 25, "2026-12-15"),
  deal("Qualified", "Solar monitoring pilot", "Solway Energy", 64000, 25, "2027-02-27"),
  deal("Qualified", "Loyalty program", "Brightwater Hotels", 37000, 30, "2027-02-12"),
  deal("Qualified", "Staff training package", "Ridgeway Schools", 18500, 25, "2027-01-29"),
  deal("Proposal", "Clinic fit-out, phase 2", "Marlow Dental Group", 72000, 60, "2026-12-19"),
  deal("Proposal", "Site safety upgrade", "Oakline Construction", 48000, 50, "2027-01-22"),
  deal("Proposal", "Cold storage sensors", "Bluefin Foods", 39500, 50, "2027-01-30"),
  deal("Negotiation", "Booking system renewal", "Brightwater Hotels", 68000, 80, "2027-01-15"),
  deal("Negotiation", "Annual support contract", "Lantern Software", 54000, 75, "2027-01-09"),
  deal("Negotiation", "Spring catalogue", "Copperfield Books", 16000, 75, "2026-12-17"),
  deal("Won", "Dispatch dashboard", "Kestrel Logistics", 46000, 100, "2026-12-18"),
  deal("Won", "Studio refit", "Tessera Design", 32000, 100, "2026-12-09"),
  deal("Won", "Records system", "Juniper Health", 41500, 100, "2026-11-24"),
  deal("Won", "Guest wifi upgrade", "Brightwater Hotels", 28200, 100, "2026-11-17"),
  deal("Won", "Packing line audit", "Bluefin Foods", 23000, 100, "2026-11-05"),
  deal("Won", "Classroom displays", "Ridgeway Schools", 38000, 100, "2026-10-21"),
  deal("Won", "Shopfront rebuild", "Copperfield Books", 28500, 100, "2026-10-08"),
  deal("Lost", "Turbine survey", "Solway Energy", 35000, 0, "2026-12-11", "Negotiation"),
  deal("Lost", "Delivery van branding", "Fennel Street Bakery", 14500, 0, "2026-11-19", "Qualified"),
  deal("Lost", "Contract templates", "Alder Legal", 22000, 0, "2026-10-14", "Proposal"),
];
const OLDER_LOST = [["Proposal", 40000], ["Qualified", 27000], ["Negotiation", 52000], ["New", 18000]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const REVENUE = [24000, 38500, 31000, 52200, 47800, 71300, 36500, 58900, 84400, 66500, 92700, 78000];
const WON = [1, 2, 1, 2, 2, 3, 1, 2, 3, 2, 3, 2];
const FOLLOW_UPS = [
  ["2026-12-18", "call", "Chase the signed quote", "Clinic fit-out, phase 2", "Proposal"],
  ["2026-12-21", "email", "Send revised print costs", "Spring catalogue", "Negotiation"],
  ["2026-12-22", "note", "Check the archive size", "Case archive move", "Qualified"],
  ["2026-12-23", "call", "Agree the renewal terms", "Booking system renewal", "Negotiation"],
  ["2026-12-23", "email", "Share the handover plan", "Dispatch dashboard", "Won"],
  ["2026-12-28", "call", "Walk through the support tiers", "Annual support contract", "Negotiation"],
  ["2026-12-30", "email", "Send two case studies", "Tomas Okafor", null],
  ["2027-01-04", "call", "Book the site visit", "Site safety upgrade", "Proposal"],
  ["2027-01-05", "note", "Confirm the pilot dates", "Solar monitoring pilot", "Qualified"],
  ["2027-01-06", "call", "Ask about the training budget", "Staff training package", "Qualified"],
  ["2027-01-07", "email", "Introduce the new contact", "Priya Raman", null],
];
const ACTIVITY = [
  ["move", "Moved from Proposal to Negotiation", "Booking system renewal", "Today, 9:40 AM"],
  ["call", "Talked through sensor placement", "Cold storage sensors", "Today, 9:05 AM"],
  ["email", "Sent the updated quote", "Site safety upgrade", "Yesterday"],
  ["move", "Moved from Negotiation to Won", "Dispatch dashboard", "Dec 18"],
  ["user", "Status changed from Qualified to Customer", "Ines Calloway", "Dec 18"],
  ["note", "Prefers a February start", "Loyalty program", "Dec 17"],
  ["call", "Intro call, wants a demo in January", "Patient booking portal", "Dec 16"],
  ["move", "Moved from New to Qualified", "Solar monitoring pilot", "Dec 15"],
  ["email", "Sent the pricing sheet", "Fleet service plan", "Dec 14"],
  ["move", "Moved from Negotiation to Lost", "Turbine survey", "Dec 11"],
];

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const day = (iso) => new Date(iso + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const stage = (id) => STAGES.find((s) => s.id === id);
const inStage = (id) => DEALS.filter((d) => d.stage === id);
const isLate = (d) => OPEN.includes(d.stage) && d.close < TODAY;
const value = (deals) => sum(deals, (d) => d.value);
const expected = (deals) => sum(deals, (d) => (d.value * d.prob) / 100);
const openDeals = DEALS.filter((d) => OPEN.includes(d.stage));
const due = (iso) => (iso < TODAY ? "Overdue" : iso === TODAY ? "Today" : "Upcoming");

const wonTotal = sum(REVENUE, (n) => n);
const reachedOpen = [
  ...openDeals.map((d) => [d.stage, d.value]),
  ...inStage("Lost").map((d) => [d.reached, d.value]), ...OLDER_LOST,
];
const FUNNEL = [...OPEN.map((id, i) => ({
  id, value: wonTotal + sum(reachedOpen.filter(([s]) => OPEN.indexOf(s) >= i), ([, v]) => v),
})), { id: "Won", value: wonTotal }].map((step, i, all) => ({
  ...step, color: stage(step.id).color, share: i ? Math.round((step.value / all[i - 1].value) * 100) : null,
}));

const PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  organizations: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4"/>',
  contacts: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  deals: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  pipeline: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
  call: '<path d="M6 3h3l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  note: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h5"/>',
  move: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.600-6 8-6s8 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
const nav = () => ["dashboard", "organizations", "contacts", "deals", "pipeline"].map((id) => {
  const label = id[0].toUpperCase() + id.slice(1);
  return `<a href="#${id === "pipeline" ? "pipeline" : "dashboard"}" data-nav="${id}">${icon(id)}<span>${label}</span></a>`;
}).join("");

// Charts are drawn at the size of their container, so text never stretches.
function draw(selector, chart) {
  const el = document.querySelector(selector);
  el.innerHTML = "";
  el.innerHTML = chart(el.clientWidth, el.clientHeight);
}
function lineChart({ line, area = 0.1, ink = "#4C6670", grid = "#E3EAEC", ring = "#fff", width = 2.5, max = 100000 }) {
  return (w, h) => {
    const box = { l: 44, r: 20, t: 26, b: 26 };
    const x = (i) => box.l + (i * (w - box.l - box.r)) / 11;
    const y = (v) => h - box.b - (v / max) * (h - box.t - box.b);
    const points = REVENUE.map((v, i) => `${x(i)},${y(v)}`).join(" ");
    const ticks = [0, 25000, 50000, 75000, 100000].map((v) =>
      `<line x1="${box.l}" x2="${w - box.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/><text x="${box.l - 8}" y="${y(v) + 4}" text-anchor="end" style="fill:${ink}">${v ? `$${v / 1000}K` : "$0"}</text>`).join("");
    const labels = MONTHS.map((m, i) => `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" style="fill:${ink}">${m}</text>`).join("");
    const step = (w - box.l - box.r) / 11;
    const hits = REVENUE.map((v, i) => `<g class="hit" data-tip="${MONTHS[i]} 2026${i === 11 ? " so far" : ""}|${money(v)}"><rect x="${x(i) - step / 2}" y="0" width="${step}" height="${h}" fill="transparent"/><circle cx="${x(i)}" cy="${y(v)}" r="5" fill="${line}" stroke="${ring}" stroke-width="2" opacity="${i === 11 || i === 10 ? 1 : 0}"/></g>`).join("");
    const mark = (i, text, anchor, dx) => `<text x="${x(i) + dx}" y="${y(REVENUE[i]) - 12}" text-anchor="${anchor}" style="fill:#073B4C;font-weight:600;font-size:12px">${text}</text>`;
    return `<svg width="${w}" height="${h}" role="img" aria-label="Revenue won per month in 2026">${ticks}${labels}<polygon points="${x(0)},${y(0)} ${points} ${x(11)},${y(0)}" fill="${line}" opacity="${area}"/><polyline points="${points}" fill="none" stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>${hits}${mark(10, money(REVENUE[10]), "middle", -14)}${mark(11, "", "end", 14)}</svg>`;
  };
}
function barChart({ color, ink = "#4C6670", base = "#E3EAEC", last = color }) {
  return (w, h) => {
    const slot = w / 12, bar = Math.min(24, slot * 0.62), floor = h - 24, unit = (floor - 24) / 3;
    const bars = WON.map((n, i) => {
      const x = i * slot + (slot - bar) / 2, top = floor - n * unit;
      return `<g class="hit" data-tip="${MONTHS[i]} 2026|${n} won"><rect x="${i * slot}" y="0" width="${slot}" height="${h}" fill="transparent"/><path d="M${x},${floor}V${top + 4}q0,-4 4,-4h${bar - 8}q4,0 4,4V${floor}z" fill="${i === 11 ? last : color}"/><text x="${x + bar / 2}" y="${top - 7}" text-anchor="middle" style="fill:#073B4C;font-weight:600">${n}</text><text x="${x + bar / 2}" y="${h - 6}" text-anchor="middle" style="fill:${ink}">${slot < 27 ? MONTHS[i][0] : MONTHS[i]}</text></g>`;
    }).join("");
    return `<svg width="${w}" height="${h}" role="img" aria-label="Deals won per month in 2026"><line x1="0" x2="${w}" y1="${floor}" y2="${floor}" stroke="${base}"/>${bars}</svg>`;
  };
}
function start(drawCharts) {
  document.body.insertAdjacentHTML("beforeend", '<div id="tip"></div>');
  const tip = document.getElementById("tip");
  const show = () => {
    const page = location.hash === "#pipeline" ? "pipeline" : "dashboard";
    document.querySelectorAll("[data-page]").forEach((el) => { el.hidden = el.dataset.page !== page; });
    document.querySelectorAll("[data-nav]").forEach((el) => el.toggleAttribute("aria-current", el.dataset.nav === page));
    if (page === "dashboard") drawCharts();
  };
  addEventListener("hashchange", show);
  addEventListener("resize", show);
  addEventListener("mousemove", (e) => {
    const hit = e.target.closest?.("[data-tip]");
    tip.style.opacity = hit ? 1 : 0;
    if (!hit) return;
    const [label, text] = hit.dataset.tip.split("|");
    tip.innerHTML = `${label} <b>${text}</b>`;
    tip.style.left = `${e.clientX}px`;
    tip.style.top = `${e.clientY}px`;
  });
  document.fonts.ready.then(show);
}
