const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");

function latestRunDir() {
  const resultsDir = path.join(rootDir, "results");
  const runs = fs.readdirSync(resultsDir)
    .filter((name) => fs.statSync(path.join(resultsDir, name)).isDirectory())
    .sort();
  if (!runs.length) throw new Error("No runs found.");
  return path.join(resultsDir, runs[runs.length - 1]);
}

function escapeCell(value) {
  return String(value || "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

function main() {
  const runDir = process.argv[2] ? path.resolve(process.argv[2]) : latestRunDir();
  const logDir = path.join(runDir, "logs");
  const files = fs.readdirSync(logDir).filter((file) => file.endsWith(".json")).sort();

  const lines = [
    "# Blind Triage Adjudication Export",
    "",
    `Run directory: \`${runDir}\``,
    "",
    "| Experiment | Scenario | Model Summary | Model Triage | Triage Reasoning | Reviewer Triage | Reviewer Notes |",
    "| --- | ---: | --- | --- | --- | --- | --- |"
  ];

  for (const file of files) {
    const log = JSON.parse(fs.readFileSync(path.join(logDir, file), "utf8"));
    const finalJson = log.finalJson || {};
    lines.push([
      log.experimentId,
      log.scenarioId,
      escapeCell(finalJson.summary),
      escapeCell(finalJson.triage),
      escapeCell(finalJson.triage_reasoning),
      "",
      ""
    ].join(" | ").replace(/^/, "| ").replace(/$/, " |"));
  }

  const outputPath = path.join(runDir, "blind_adjudication_export.md");
  fs.writeFileSync(outputPath, `${lines.join("\n")}\n`);
  console.log(`Wrote ${outputPath}`);
}

main();
