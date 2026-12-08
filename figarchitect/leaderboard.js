(() => {
  const mount = document.querySelector("#leaderboard");
  if (!mount) return;

  const benchmarks = [
    {name: "CraftBench", tasks: 59, metrics: ["Faithfulness", "Readability", "Acad. Format", "Overall"]},
    {name: "FigureBench", tasks: 300, metrics: ["Accuracy", "Completeness", "Clarity", "Overall"]}
  ];
  // Main paper, Table 1.
  const groups = [
    {
      name: "Direct model generation",
      rows: [
        {method: "Qwen Direct SVG", scores: [6.741, 5.948, 6.138, 6.415, 7.829, 7.991, 7.281, 7.419]},
        {method: "GPT-6 Astra Direct", scores: [6.881, 6.678, 6.797, 6.810, 8.095, 8.097, 7.947, 8.007]}
      ]
    },
    {
      name: "General-purpose agent harness",
      rows: [
        {method: "Codex–Astra", scores: [6.864, 6.610, 6.661, 6.758, 7.999, 7.957, 7.907, 7.960]}
      ]
    },
    {
      name: "Specialized figure workflows",
      rows: [
        {method: "AutoFigure-Edit", scores: [5.254, 5.288, 4.034, 5.042, 5.245, 6.021, 5.222, 5.328]},
        {method: "Crafter", scores: [6.390, 6.492, 6.492, 6.436, 6.590, 7.091, 6.932, 7.084], sharedFigureBench: true},
        {method: "FigTree (one round)", scores: [5.254, 6.051, 5.797, 5.570, 5.404, 4.752, 6.563, 5.811], sharedFigureBench: true},
        {method: "FigArchitect–Qwen", scores: [7.271, 6.915, 7.237, 7.168, 8.658, 8.693, 8.348, 8.468], highlight: true}
      ]
    }
  ];
  const metrics = benchmarks.flatMap(benchmark => benchmark.metrics);

  mount.innerHTML = `
    <figure class="lb-figure">
      <div class="lb-scroll" role="region" tabindex="0" aria-label="Benchmark leaderboard table">
        <table aria-describedby="lb-scope">
          <caption class="lb-sr-only">Main results on CraftBench and FigureBench</caption>
          <colgroup><col class="lb-method-col"></colgroup>
          ${benchmarks.map(benchmark => `<colgroup span="${benchmark.metrics.length}"></colgroup>`).join("")}
          <thead>
            <tr class="lb-benchmarks">
              <th rowspan="2" scope="col" class="lb-method">Method</th>
              ${benchmarks.map(benchmark => `<th colspan="${benchmark.metrics.length}" scope="colgroup">
                ${benchmark.name} <span class="lb-direction" aria-label="Higher is better">↑</span>
                <span class="lb-tasks">${benchmark.tasks} tasks</span>
              </th>`).join("")}
            </tr>
            <tr class="lb-metrics">
              ${metrics.map(metric => `<th scope="col" class="${metric === "Overall" ? "lb-overall" : ""}">${metric}</th>`).join("")}
            </tr>
          </thead>
          ${groups.map(group => `<tbody>
            <tr class="lb-category"><th scope="rowgroup" colspan="${metrics.length + 1}">${group.name}</th></tr>
            ${group.rows.map(row => `<tr class="lb-score-row${row.highlight ? " lb-highlight" : ""}">
              <th scope="row" class="lb-method">${row.method}${row.sharedFigureBench ? '<sup aria-hidden="true">†</sup><span class="lb-sr-only"> (shared FigureBench subset)</span>' : ""}</th>
              ${row.scores.map((score, index) => `<td class="${metrics[index] === "Overall" ? "lb-overall" : ""}">
                ${score === null ? '<span class="lb-sr-only">Unreported</span><span aria-hidden="true">—</span>' : score.toFixed(3)}
              </td>`).join("")}
            </tr>`).join("")}
          </tbody>`).join("")}
        </table>
      </div>
      <figcaption id="lb-scope">† Crafter and FigTree (one round) use the same 100 FigureBench tasks. The other FigureBench rows use 300 tasks. Scores average valid judgments.</figcaption>
    </figure>`;
})();
