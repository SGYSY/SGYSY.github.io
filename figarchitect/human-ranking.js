(() => {
  const mount = document.querySelector("#human-evaluation");
  if (!mount) return;

  // Main paper Figure 7 and the human-ranking table in the supplement.
  const ranks = [
    {method: "FigArchitect–Qwen", mean: 1.875, low: 1.767, high: 1.989, highlight: true},
    {method: "Astra Direct", mean: 3.036, low: 2.903, high: 3.169},
    {method: "Codex–Astra", mean: 3.128, low: 2.975, high: 3.283},
    {method: "Crafter", mean: 3.208, low: 3.042, high: 3.381},
    {method: "AutoFigure-Edit", mean: 4.814, low: 4.689, high: 4.933},
    {method: "Qwen Direct", mean: 4.939, low: 4.828, high: 5.050}
  ];
  const position = rank => ((rank - 1) * 20).toFixed(3) + "%";
  const format = rank => rank.toFixed(3);
  const ticks = [1, 2, 3, 4, 5, 6];

  mount.innerHTML = `
    <div class="hr-card">
      <h3>Blinded human evaluation</h3>
      <p class="hr-protocol">Three blinded reviewers ranked six systems on 120 tasks by suitability for use in a paper.</p>
      <div class="hr-layout">
        <figure class="hr-chart">
          <table aria-describedby="hr-caption">
            <caption class="hr-sr-only">Mean ranks from the blinded human evaluation</caption>
            <colgroup><col class="hr-method-col"><col><col class="hr-rank-col"></colgroup>
            <thead>
              <tr>
                <th scope="col"><span class="hr-sr-only">System</span></th>
                <th scope="col">
                  <span class="hr-sr-only">Rank scale from one to six</span>
                  <div class="hr-axis" aria-hidden="true">
                    ${ticks.map(rank => `<span style="--x:${position(rank)}">${rank}</span>`).join("")}
                  </div>
                </th>
                <th scope="col"><span class="hr-rank-label">Mean rank</span></th>
              </tr>
            </thead>
            <tbody>
              ${ranks.map(rank => `
                <tr${rank.highlight ? ' class="hr-highlight"' : ""}>
                  <th scope="row">${rank.method}</th>
                  <td aria-hidden="true">
                    <div class="hr-track" style="--mean:${position(rank.mean)};--low:${position(rank.low)};--high:${position(rank.high)}">
                      <span class="hr-whisker"></span><span class="hr-dot"></span>
                    </div>
                  </td>
                  <td class="hr-value">
                    ${format(rank.mean)}
                    <span class="hr-sr-only">, 95% confidence interval ${format(rank.low)} to ${format(rank.high)}</span>
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
          <figcaption id="hr-caption">Lower rank is better. Whiskers show 95% task-bootstrap confidence intervals.</figcaption>
        </figure>
        <dl class="hr-summary">
          <dt>FigArchitect–Qwen placed in the top two</dt>
          <dd><strong>76.9%</strong><small>277 of 360 rankings</small></dd>
        </dl>
      </div>
    </div>`;
})();
