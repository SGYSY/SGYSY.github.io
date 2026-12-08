(() => {
  const mount = document.querySelector("#benchmark-v3");
  const data = document.querySelector("#frontier-data");
  if (!mount || !data) return;

  const records = JSON.parse(data.textContent);
  const methods = {
    ours_qwen: {name: "FigArchitect–Qwen", label: "FigArchitect–Qwen", color: "#2259ad", bar: "#5288da", placement: "above", rank: 1},
    ours_deepseek: {name: "FigArchitect–DeepSeek", label: "FigArchitect–DeepSeek", color: "#476c9e", bar: "#89a7d0", placement: "right-above", rank: 2},
    astra_direct: {name: "GPT-6 Astra Direct", label: "Astra Direct", color: "#46617f", bar: "#9aabbe", placement: "left-below", rank: 3},
    codex_astra: {name: "Codex–Astra", label: "Codex–Astra", color: "#565a74", bar: "#a4a8bf", placement: "left-above", craftPlacement: "left-below", rank: 4},
    qwen_direct: {name: "Qwen Direct SVG", label: "Qwen Direct SVG", color: "#586977", bar: "#a5b5c3", placement: "right", rank: 5},
    autofigure_edit: {name: "AutoFigure-Edit", label: "AutoFigure-Edit", color: "#6e7385", bar: "#b0b7c6", placement: "left", rank: 6},
    crafter: {name: "Crafter", label: "Crafter", color: "#5e716b", bar: "#aabbb4", placement: "left", rank: 7},
    figtree: {name: "FigTree · 1 round", label: "FigTree · 1 round", color: "#666384", bar: "#aca9c4", placement: "left-below", rank: 8}
  };

  mount.innerHTML = `
    <div class="b3-grid">
      <div class="b3-panel b3-quality">
        <div class="b3-quality-head">
          <div><h3 id="b3-quality-title">Quality and Cost</h3><p id="b3-scope"></p></div>
          <div class="b3-switch" role="group" aria-label="Quality–cost benchmark">
            <button type="button" data-b3-bench="craftbench" aria-pressed="false">CraftBench</button>
            <button type="button" data-b3-bench="figurebench" aria-pressed="true">FigureBench</button>
          </div>
        </div>
        <figure aria-labelledby="b3-quality-title">
          <div id="b3-plot" class="b3-plot" role="group"></div>
          <figcaption>Quality uses the shared 120-task subset. Whiskers show 95% bootstrap intervals where available.</figcaption>
        </figure>
        <section class="b3-pilot" aria-labelledby="b3-pilot-title">
          <div class="b3-pilot-head">
            <h4 id="b3-pilot-title">FigTree Revision Budgets</h4>
            <span>8 matched tasks · mean score</span>
          </div>
          <div class="b3-pilot-steps">
            <div class="b3-pilot-step"><strong>6.408</strong><span>1 revision round</span></div>
            <div class="b3-pilot-step"><strong>6.448</strong><span>Up to 3 repairs per node</span></div>
          </div>
          <p class="b3-pilot-note">The multi-round pilot recorded $68.15 across 12 attempts, including retries.</p>
        </section>
      </div>
      <figure class="b3-panel b3-cost" aria-labelledby="b3-cost-title">
        <div class="b3-cost-head"><h3 id="b3-cost-title">Cost per Figure</h3><span>Generation API · USD</span></div>
        <div class="b3-cost-bars" id="b3-cost-bars"></div>
        <div class="b3-cost-summary">
          <strong>≈93%</strong>
          <span>lower cost than Codex–Astra<br><small>$0.121 vs $1.852 per figure · full evaluation</small></span>
        </div>
        <figcaption>FigTree’s estimate uses its original one-round run of 120 outputs. Crafter and AutoFigure-Edit use configuration estimates.</figcaption>
      </figure>
    </div>`;

  const plot = mount.querySelector("#b3-plot");
  const scope = mount.querySelector("#b3-scope");
  const tabs = [...mount.querySelectorAll("[data-b3-bench]")];
  const pairs = new Map();
  const tooltip = document.createElement("div");
  tooltip.className = "b3-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  let hoveredMethod = null;
  let focusedMethod = null;
  const logMin = Math.log10(0.004);
  const logMax = Math.log10(4);
  const costPosition = cost => 100 * (Math.log10(cost) - logMin) / (logMax - logMin);
  const formatCost = cost => "$" + cost.toFixed(3);
  const percent = value => value.toFixed(3) + "%";

  function node(tag, className, value) {
    const result = document.createElement(tag);
    result.className = className;
    if (value !== undefined) result.textContent = value;
    return result;
  }

  function tick(axis, position, caption) {
    const line = node("span", "b3-tick b3-tick-" + axis);
    line.setAttribute("aria-hidden", "true");
    line.style.setProperty("--position", percent(position));
    line.append(node("span", "b3-tick-label", caption));
    return line;
  }

  function whisker(axis, lower, upper, fixed) {
    const line = node("span", "b3-whisker b3-whisker-" + axis);
    line.setAttribute("aria-hidden", "true");
    line.style.setProperty("--start", percent(lower));
    line.style.setProperty("--length", percent(upper - lower));
    line.style.setProperty("--fixed", percent(fixed));
    return line;
  }

  function matchLabel(item) {
    return methods[item.method].name + ", " + item.score.value.toFixed(3) + " Overall, " +
      formatCost(item.cost.value) + " estimated model API cost per figure";
  }

  function showLinked(methodId) {
    const selected = pairs.get(methodId);
    mount.classList.toggle("b3-engaged", Boolean(selected));
    for (const pair of pairs.values()) {
      pair.row.classList.toggle("b3-active", pair === selected);
      pair.point?.classList.toggle("b3-active", pair === selected);
    }
    tooltip.hidden = !selected;
    if (!selected) return;

    tooltip.style.setProperty("--x", percent(selected.x));
    tooltip.style.setProperty("--y", percent(selected.y));
    tooltip.classList.toggle("b3-tooltip-below", selected.y < 30);
    const name = node("strong", "", methods[methodId].name);
    const score = selected.item.score.value.toFixed(3) + " Overall";
    const cost = formatCost(selected.item.cost.value) + " per figure";
    tooltip.replaceChildren(name, node("span", "", score + " · " + cost));
  }

  function linkControl(control, methodId) {
    control.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      hoveredMethod = methodId;
      showLinked(methodId);
    });
    control.addEventListener("pointerleave", () => {
      if (hoveredMethod === methodId) hoveredMethod = null;
      showLinked(hoveredMethod || focusedMethod);
    });
    control.addEventListener("focus", () => {
      focusedMethod = methodId;
      showLinked(methodId);
    });
    control.addEventListener("blur", () => {
      if (focusedMethod === methodId) focusedMethod = null;
      showLinked(hoveredMethod || focusedMethod);
    });
    control.addEventListener("click", () => {
      control.focus({preventScroll: true});
      showLinked(methodId);
    });
  }

  function renderCosts() {
    const bars = mount.querySelector("#b3-cost-bars");
    const reference = records.filter(item => item.benchmark === "figurebench").sort((a, b) => methods[a.method].rank - methods[b.method].rank);
    const max = Math.max(...reference.map(item => item.cost.value));
    for (const item of reference) {
      const method = methods[item.method];
      const row = node("button", "b3-cost-row b3-" + item.method);
      row.type = "button";
      row.style.setProperty("--bar-color", method.bar);
      row.style.setProperty("--bar-width", percent(item.cost.value * 100 / max));
      const name = node("span", "b3-cost-name");
      const idx = node("span", "b3-rank-token", method.rank);
      idx.setAttribute("aria-hidden", "true");
      name.append(idx, node("span", "", method.name));
      const head = node("span", "b3-cost-row-head");
      const readings = node("span", "b3-cost-values");
      const score = node("span", "b3-cost-score");
      score.setAttribute("aria-hidden", "true");
      readings.append(score, node("strong", "", formatCost(item.cost.value)));
      head.append(name, readings);
      const track = node("span", "b3-cost-track");
      track.setAttribute("aria-hidden", "true");
      track.append(node("span", "b3-cost-fill"));
      row.append(head, track);
      bars.append(row);
      pairs.set(item.method, {row, score});
      linkControl(row, item.method);
    }
  }

  function renderPlot(benchmark) {
    const isCraft = benchmark === "craftbench";
    const yLow = isCraft ? 4.65 : 4.7;
    const yHigh = isCraft ? 7.82 : 9.24;
    const scorePosition = score => 100 * (yHigh - score) / (yHigh - yLow);
    const entries = records.filter(item => item.benchmark === benchmark);
    const axis = node("div", "b3-plot-inner");
    hoveredMethod = null;
    focusedMethod = null;
    showLinked(null);

    for (const [value, label] of [[0.01, "$0.01"], [0.1, "$0.10"], [1, "$1.00"]]) {
      axis.append(tick("x", costPosition(value), label));
    }
    for (const value of isCraft ? [5, 6, 7] : [5, 6, 7, 8, 9]) {
      axis.append(tick("y", scorePosition(value), value));
    }

    for (const item of entries) {
      const method = methods[item.method];
      const x = costPosition(item.cost.value);
      const y = scorePosition(item.score.value);
      const placement = isCraft && method.craftPlacement ? method.craftPlacement : method.placement;
      const group = node("div", "b3-point-group b3-" + item.method + " b3-label-" + placement);
      group.style.setProperty("--x", percent(x));
      group.style.setProperty("--y", percent(y));
      group.style.setProperty("--point-color", method.color);
      group.style.setProperty("--stagger", method.rank * 32 + "ms");

      if (item.cost.interval) {
        const [lower, upper] = item.cost.interval;
        group.append(whisker("x", costPosition(lower), costPosition(upper), y));
      }
      if (item.score.interval) {
        const [lower, upper] = item.score.interval;
        group.append(whisker("y", scorePosition(upper), scorePosition(lower), x));
      }
      const marker = node("button", "b3-point-button");
      marker.type = "button";
      marker.setAttribute("aria-label", matchLabel(item));
      marker.append(node("span", "b3-dot"));
      const adornments = [
        node("span", "b3-guide b3-guide-x"),
        node("span", "b3-guide b3-guide-y"),
        node("span", "b3-point-label", method.label),
        node("span", "b3-point-number", method.rank)
      ];
      for (const adornment of adornments) adornment.setAttribute("aria-hidden", "true");
      group.append(...adornments, marker);
      linkControl(marker, item.method);
      const pair = pairs.get(item.method);
      Object.assign(pair, {item, point: group, x, y});
      pair.score.textContent = item.score.value.toFixed(3);
      pair.row.setAttribute("aria-label", matchLabel(item));
      axis.append(group);
    }

    const benchName = isCraft ? "CraftBench" : "FigureBench";
    scope.textContent = (isCraft ? "20" : "100") + " shared " + benchName + " tasks";
    plot.setAttribute("aria-label", benchName + ", Overall against log-scale cost per figure");
    axis.append(tooltip);
    plot.replaceChildren(axis, node("span", "b3-axis-title b3-axis-cost", "Estimated API cost per figure (log scale)"),
      node("span", "b3-axis-title b3-axis-score", "Overall score"));
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.b3Bench === benchmark));
  }

  for (const tab of tabs) tab.addEventListener("click", () => renderPlot(tab.dataset.b3Bench));
  renderCosts();
  renderPlot("figurebench");
  mount.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    hoveredMethod = null;
    focusedMethod = null;
    showLinked(null);
  });
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      mount.classList.add("b3-live");
      reveal.disconnect();
    }, {threshold: 0.16});
    reveal.observe(plot);
  }
})();
