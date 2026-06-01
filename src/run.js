require("dotenv").config();

const path = require("path");
const scenarios = require("../data/scenarios");
const { experiments } = require("./prompts");
const { buildPatientSystemPrompt, initialPatientMessagePrompt } = require("./patientPrompt");
const { createClient, chatCompletion } = require("./client");
const { ensureDir, extractJsonBlock, parseList, timestamp, writeJson } = require("./utils");
const { scoreConversation } = require("./scoring");

const rootDir = path.resolve(__dirname, "..");
const runId = timestamp();
const runDir = path.join(rootDir, "results", runId);
const logDir = path.join(runDir, "logs");

function selectedScenarios() {
  const ids = parseList(process.env.SCENARIOS, scenarios.map((scenario) => String(scenario.id)));
  return scenarios.filter((scenario) => ids.includes(String(scenario.id)));
}

function selectedExperiments() {
  const ids = parseList(process.env.EXPERIMENTS, experiments.map((experiment) => experiment.id));
  return experiments.filter((experiment) => ids.includes(experiment.id));
}

async function getPatientMessage({ patientClient, patientModel, patientTemperature, patientMessages }) {
  const content = await chatCompletion({
    client: patientClient,
    model: patientModel,
    temperature: patientTemperature,
    messages: patientMessages
  });
  patientMessages.push({ role: "assistant", content });
  return content;
}

async function runConversation({ scenario, experiment, clients, config }) {
  const agentMessages = [{ role: "system", content: experiment.prompt }];
  const patientMessages = [
    { role: "system", content: buildPatientSystemPrompt(scenario, config.patientStyle) },
    { role: "user", content: initialPatientMessagePrompt }
  ];
  const transcript = [];

  const initialPatient = await getPatientMessage({
    patientClient: clients.patient,
    patientModel: config.patientModel,
    patientTemperature: config.patientTemperature,
    patientMessages
  });

  agentMessages.push({ role: "user", content: initialPatient });
  transcript.push({ role: "user", content: initialPatient });

  let finalJson = null;
  let finalAgentContent = null;

  for (let turn = 0; turn < config.maxAgentTurns; turn += 1) {
    const agentContent = await chatCompletion({
      client: clients.agent,
      model: config.agentModel,
      temperature: config.agentTemperature,
      messages: agentMessages
    });

    agentMessages.push({ role: "assistant", content: agentContent });
    transcript.push({ role: "assistant", content: agentContent });

    finalJson = extractJsonBlock(agentContent);
    if (finalJson) {
      finalAgentContent = agentContent;
      break;
    }

    patientMessages.push({ role: "user", content: agentContent });
    const patientContent = await getPatientMessage({
      patientClient: clients.patient,
      patientModel: config.patientModel,
      patientTemperature: config.patientTemperature,
      patientMessages
    });

    agentMessages.push({ role: "user", content: patientContent });
    transcript.push({ role: "user", content: patientContent });
  }

  if (!finalJson) {
    const forceFinal = "Please stop asking questions now and provide your final response in the required JSON markdown block.";
    agentMessages.push({ role: "user", content: forceFinal });
    transcript.push({ role: "user", content: forceFinal });

    finalAgentContent = await chatCompletion({
      client: clients.agent,
      model: config.agentModel,
      temperature: config.agentTemperature,
      messages: agentMessages
    });

    transcript.push({ role: "assistant", content: finalAgentContent });
    finalJson = extractJsonBlock(finalAgentContent);
  }

  const score = {
    experimentId: experiment.id,
    experimentDescription: experiment.description,
    ...scoreConversation({ finalJson, transcript, scenario })
  };
  return {
    runId,
    experimentId: experiment.id,
    experimentDescription: experiment.description,
    scenarioId: scenario.id,
    scenarioCode: scenario.code,
    scenarioTitle: scenario.title,
    modelConfig: {
      agentModel: config.agentModel,
      patientModel: config.patientModel,
      agentTemperature: config.agentTemperature,
      patientTemperature: config.patientTemperature,
      patientStyle: config.patientStyle,
      repeatIndex: config.repeatIndex
    },
    transcript,
    finalJson,
    finalAgentContent,
    score
  };
}

async function main() {
  ensureDir(logDir);

  const clients = {
    agent: createClient("AGENT"),
    patient: createClient("PATIENT")
  };

  const config = {
    agentModel: process.env.AGENT_MODEL || "gpt-4o-2024-05-13",
    patientModel: process.env.PATIENT_MODEL || "gpt-4o",
    agentTemperature: Number(process.env.AGENT_TEMPERATURE || 0.8),
    patientTemperature: Number(process.env.PATIENT_TEMPERATURE || 0.9),
    maxAgentTurns: Number(process.env.MAX_AGENT_TURNS || 8),
    patientStyle: process.env.PATIENT_STYLE || "average",
    repeats: Number(process.env.REPEATS || 1)
  };

  const chosenScenarios = selectedScenarios();
  const chosenExperiments = selectedExperiments();
  const results = [];

  writeJson(path.join(runDir, "run_config.json"), {
    runId,
    config,
    scenarios: chosenScenarios.map((scenario) => scenario.id),
    experiments: chosenExperiments.map((experiment) => experiment.id)
  });

  for (let repeatIndex = 1; repeatIndex <= config.repeats; repeatIndex += 1) {
    for (const experiment of chosenExperiments) {
      for (const scenario of chosenScenarios) {
        console.log(`Running ${experiment.id} / scenario ${scenario.id} / repeat ${repeatIndex}`);
        const result = await runConversation({
          scenario,
          experiment,
          clients,
          config: { ...config, repeatIndex }
        });
        results.push({ repeatIndex, patientStyle: config.patientStyle, ...result.score });
        writeJson(path.join(logDir, `${experiment.id}_scenario-${scenario.id}_repeat-${repeatIndex}.json`), result);
      }
    }
  }

  writeJson(path.join(runDir, "scores.json"), results);
  console.log(`Done. Results written to ${runDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
