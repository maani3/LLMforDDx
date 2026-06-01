const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");

function latestRunDir() {
  const resultsDir = path.join(rootDir, "results");
  if (!fs.existsSync(resultsDir)) throw new Error("No results directory found. Run npm run run first.");
  const runs = fs.readdirSync(resultsDir)
    .filter((name) => fs.statSync(path.join(resultsDir, name)).isDirectory())
    .sort();
  if (!runs.length) throw new Error("No runs found. Run npm run run first.");
  return path.join(resultsDir, runs[runs.length - 1]);
}

function groupByExperiment(scores) {
  const grouped = new Map();
  for (const score of scores) {
    if (!grouped.has(score.experimentId)) grouped.set(score.experimentId, []);
    grouped.get(score.experimentId).push(score);
  }
  return grouped;
}

function pct(value) {
  return `${Math.round(value * 1000) / 10}%`;
}

function main() {
  const runDir = process.argv[2] ? path.resolve(process.argv[2]) : latestRunDir();
  const scoresPath = path.join(runDir, "scores.json");
  const scores = JSON.parse(fs.readFileSync(scoresPath, "utf8"));
  const grouped = groupByExperiment(scores);
  const lines = [`# Experiment Report`, "", `Run directory: \`${runDir}\``, ""];

  lines.push("| Experiment | Triage Accuracy | Avg Condition Matches | Avg Questions | Parse Failures |");
  lines.push("| --- | ---: | ---: | ---: | ---: |");

  for (const [experimentId, experimentScores] of grouped.entries()) {
    const total = experimentScores.length;
    const correct = experimentScores.filter((score) => score.triageCorrect).length;
    const avgConditions = experimentScores.reduce((sum, score) => sum + score.conditionMatches, 0) / total;
    const avgQuestions = experimentScores.reduce((sum, score) => sum + score.questionCount, 0) / total;
    const parseFailures = experimentScores.filter((score) => !score.parsedFinalJson).length;

    lines.push(`| ${experimentId} | ${correct}/${total} (${pct(correct / total)}) | ${avgConditions.toFixed(2)} | ${avgQuestions.toFixed(2)} | ${parseFailures} |`);
  }

  lines.push("", "## Scenario Details", "");
  lines.push("| Experiment | Scenario | Gold | Predicted | Correct | Conditions | Questions |");
  lines.push("| --- | ---: | --- | --- | --- | ---: | ---: |");

  for (const score of scores) {
    lines.push(`| ${score.experimentId} | ${score.scenarioId} | ${score.goldTriage} | ${score.triage || "parse_failed"} | ${score.triageCorrect ? "yes" : "no"} | ${score.conditionMatches} | ${score.questionCount} |`);
  }

  const reportPath = path.join(runDir, "report.md");
  fs.writeFileSync(reportPath, `${lines.join("\n")}\n`);
  console.log(lines.join("\n"));
  console.log(`\nReport written to ${reportPath}`);
}

main();
