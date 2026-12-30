const state = { rows: [], hub: "ALL", days: 30 };
const tooltip = d3.select("#tooltip");

async function init() {
  state.rows = await d3.json("data.json");
  bindControls();
  render();
}

function bindControls() {
  d3.select("#hubFilter").on("change", (e) => {
    state.hub = e.target.value;
    render();
  });
  d3.select("#daysFilter").on("change", (e) => {
    state.days = Number(e.target.value);
    render();
  });
  d3.select("#exportCsvBtn").on("click", exportCsv);
}

function getFilteredRows() {
  const dates = [...new Set(state.rows.map((r) => r.date))].sort();
  const allowedDates = new Set(dates.slice(-state.days));
  return state.rows.filter(
    (r) => allowedDates.has(r.date) && (state.hub === "ALL" || r.hub === state.hub)
  );
}

function avg(arr, key) {
  return arr.length ? arr.reduce((s, r) => s + r[key], 0) / arr.length : 0;
}

function render() {
  const rows = getFilteredRows();
  renderKPIs(rows);
  renderHubChart(rows);
  renderCauseChart(rows);
  renderTrendChart(rows);
  renderTable(rows);
}

function renderKPIs(rows) {
  const kpis = [
    { label: "D0 On-Time", value: `${avg(rows, "d0_pct").toFixed(1)}%` },
    { label: "A14 Arrival", value: `${avg(rows, "a14_pct").toFixed(1)}%` },
    { label: "Turnaround", value: `${avg(rows, "turnaround_min").toFixed(0)}m` },
    { label: "Load Factor", value: `${avg(rows, "load_factor_pct").toFixed(1)}%` },
    { label: "Total Delay", value: `${d3.sum(rows, (r) => r.delay_mins)}m` }
  ];
  const grid = d3.select("#kpiGrid").html("");
  kpis.forEach((k) => {
    const card = grid.append("div").attr("class", "kpi");
    card.append("div").attr("class", "kpi-label").text(k.label);
    card.append("div").attr("class", "kpi-value").text(k.value);
  });
}

function showTip(event, html) {
  tooltip
    .attr("hidden", null)
    .html(html)
    .style("left", `${event.clientX + 12}px`)
    .style("top", `${event.clientY + 12}px`);
}
function hideTip() {
  tooltip.attr("hidden", true);
}

function renderHubChart(rows) {
  const container = d3.select("#hubChart").html("");
  const byHub = d3.rollups(rows, (v) => avg(v, "d0_pct"), (d) => d.hub);
  const w = 520, h = 240, m = { top: 16, right: 16, bottom: 32, left: 42 };
  const svg = container.append("svg").attr("viewBox", `0 0 ${w} ${h}`);
  const x = d3.scaleBand().domain(byHub.map((d) => d[0])).range([m.left, w - m.right]).padding(0.25);
  const y = d3.scaleLinear().domain([60, 100]).range([h - m.bottom, m.top]);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x)).attr("color", "#9fb0c7");
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(4)).attr("color", "#9fb0c7");

  svg.append("line")
    .attr("x1", m.left).attr("x2", w - m.right)
    .attr("y1", y(80)).attr("y2", y(80))
    .attr("stroke", "#f59e0b").attr("stroke-dasharray", "4 4");

  svg.selectAll("rect").data(byHub).join("rect")
    .attr("x", (d) => x(d[0])).attr("y", (d) => y(d[1]))
    .attr("width", x.bandwidth()).attr("height", (d) => h - m.bottom - y(d[1]))
    .attr("fill", (d) => (d[1] >= 80 ? "#005DAA" : "#ef4444"))
    .on("mousemove", (e, d) => showTip(e, `<strong>${d[0]}</strong>: ${d[1].toFixed(1)}% D0`))
    .on("mouseleave", hideTip);
}

function renderCauseChart(rows) {
  const container = d3.select("#causeChart").html("");
  const keys = ["carrier", "late_aircraft", "weather", "nas_atc", "security"];
  const totals = keys.map((k) => ({ cause: k, mins: d3.sum(rows, (r) => r.causes[k]) }));
  const w = 520, h = 240, m = { top: 16, right: 16, bottom: 32, left: 95 };
  const svg = container.append("svg").attr("viewBox", `0 0 ${w} ${h}`);
  const x = d3.scaleLinear().domain([0, d3.max(totals, (d) => d.mins) || 1]).range([m.left, w - m.right]);
  const y = d3.scaleBand().domain(totals.map((d) => d.cause)).range([m.top, h - m.bottom]).padding(0.25);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x).ticks(4)).attr("color", "#9fb0c7");
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y)).attr("color", "#9fb0c7");

  svg.selectAll("rect").data(totals).join("rect")
    .attr("x", m.left).attr("y", (d) => y(d.cause))
    .attr("width", (d) => x(d.mins) - m.left).attr("height", y.bandwidth())
    .attr("fill", "#38bdf8")
    .on("mousemove", (e, d) => showTip(e, `<strong>${d.cause}</strong>: ${d.mins} mins`))
    .on("mouseleave", hideTip);
}

function renderTrendChart(rows) {
  const container = d3.select("#trendChart").html("");
  const byDate = d3.rollups(rows, (v) => avg(v, "d0_pct"), (d) => d.date).sort((a, b) => a[0].localeCompare(b[0]));
  const w = 1080, h = 220, m = { top: 16, right: 20, bottom: 32, left: 45 };
  const svg = container.append("svg").attr("viewBox", `0 0 ${w} ${h}`);
  const x = d3.scalePoint().domain(byDate.map((d) => d[0])).range([m.left, w - m.right]);
  const y = d3.scaleLinear().domain([65, 95]).range([h - m.bottom, m.top]);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x)).attr("color", "#9fb0c7");
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(4)).attr("color", "#9fb0c7");

  const line = d3.line().x((d) => x(d[0])).y((d) => y(d[1]));
  svg.append("path").datum(byDate).attr("fill", "none").attr("stroke", "#22c55e").attr("stroke-width", 2.5).attr("d", line);
}

function renderTable(rows) {
  const atRisk = rows.filter((r) => r.d0_pct < 80 || r.delay_mins >= 400).slice(0, 15);
  const tbody = d3.select("#riskTableBody").html("");
  atRisk.forEach((r) => {
    const topCause = Object.entries(r.causes).sort((a, b) => b[1] - a[1])[0][0];
    const tr = tbody.append("tr");
    [r.date, r.hub, r.route, `${r.d0_pct.toFixed(1)}%`, r.turnaround_min, r.delay_mins, topCause]
      .forEach((val) => tr.append("td").text(val));
  });
}

function exportCsv() {
  const rows = getFilteredRows();
  const header = "date,hub,route,d0_pct,a14_pct,turnaround_min,load_factor_pct,delay_mins";
  const lines = rows.map((r) => [r.date, r.hub, r.route, r.d0_pct, r.a14_pct, r.turnaround_min, r.load_factor_pct, r.delay_mins].join(","));
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "noc_filtered_report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

init();
