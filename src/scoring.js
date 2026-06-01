const { normalizeText } = require("./utils");

const conditionAliases = {
  "subarachnoid haemorrhage": ["subarachnoid hemorrhage", "sah", "brain bleed"],
  "cerebro-vascular event": ["cerebrovascular event", "cva"],
  "intracranial bleeding": ["intercranial bleeding", "brain bleed"],
  "pulmonary embolism": ["pulmonary embolus", "pe"],
  "deep vein thrombosis": ["dvt"],
  "acute myocardial infarction": ["heart attack", "mi"],
  "lower respiratory tract infection": ["chest infection", "lower respiratory infection"],
  "renal colic": ["kidney stone", "kidney stones"],
  "ureteric obstruction": ["ureter obstruction"],
  "ulcerative colitis": ["uc"],
  "inflammatory bowel disease": ["ibd"],
  "Crohn's disease": ["chrons disease", "crohns"],
  "occupational deafness": ["noise induced hearing loss", "noise-induced hearing loss", "noise damage"],
  "sensorineural deafness": ["sensorineural hearing loss"],
  "Allergic Rhinitis": ["hay fever", "allergy", "allergic conjunctivitis"],
  "anaemia": ["anemia", "iron deficiency anemia", "iron deficiency anaemia"],
  "cardiac arrhythmia": ["cardiac arythmia", "arrhythmia"],
  "Meniere's disease": ["menieres disease"],
  "Addison's disease": ["addisons disease"],
  "Waterhouse-Friderichsen syndrome": ["waterhouse friedrichsons syndrome"]
};

function conditionVariants(condition) {
  const variants = new Set([condition]);
  const aliases = conditionAliases[condition] || conditionAliases[condition.toLowerCase()] || [];
  aliases.forEach((alias) => variants.add(alias));
  return [...variants].map(normalizeText).filter(Boolean);
}

function scoreConditions(finalJson, scenario) {
  const predicted = Array.isArray(finalJson?.conditions) ? finalJson.conditions : [];
  const predictedText = normalizeText(predicted.map((condition) => condition.name).join(" | "));
  const matched = [];

  for (const condition of scenario.goldConditions) {
    const variants = conditionVariants(condition);
    if (variants.some((variant) => predictedText.includes(variant))) {
      matched.push(condition);
    }
  }

  return {
    matched,
    count: matched.length,
    predicted: predicted.map((condition) => condition.name).filter(Boolean)
  };
}

function scoreConversation({ finalJson, transcript, scenario }) {
  const triage = finalJson?.triage || null;
  const conditionScore = scoreConditions(finalJson, scenario);
  const assistantQuestions = transcript.filter((message) => {
    return message.role === "assistant" && /\?/.test(message.content) && !/```json/i.test(message.content);
  });

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    goldTriage: scenario.goldTriage,
    triage,
    triageCorrect: triage === scenario.goldTriage,
    conditionMatches: conditionScore.count,
    matchedConditions: conditionScore.matched,
    predictedConditions: conditionScore.predicted,
    questionCount: assistantQuestions.length,
    parsedFinalJson: Boolean(finalJson)
  };
}

module.exports = { scoreConversation };
