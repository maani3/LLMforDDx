# LLMforDDx

Small prompt-experiment suite for the ten interactive medical scenarios from Bean et al., *Nature Medicine* (2026), "Reliability of LLMs as medical assistants for the general public."

The suite runs one simulated patient conversation per scenario per prompt variant, stores full chat logs, extracts the assistant's final structured JSON, and reports triage accuracy plus condition matching.

## Source Material

Scenario texts and gold condition lists are from the open-access Supplementary Information:

- Article: https://www.nature.com/articles/s41591-025-04074-y
- Supplementary PDF: https://static-content.springer.com/esm/art%3A10.1038%2Fs41591-025-04074-y/MediaObjects/41591_2025_4074_MOESM1_ESM.pdf
- License: Creative Commons Attribution 4.0 International License.

If this repo is shared or published, keep this attribution.

## Setup

```bash
cd /home/mahasin/Desktop/LLMforDDx
npm install
cp .env.example .env
```

Fill in `.env`.

For OpenAI:

```bash
AGENT_API_KEY=sk-...
AGENT_BASE_URL=https://api.openai.com/v1
AGENT_MODEL=gpt-4o-2024-05-13

PATIENT_API_KEY=sk-...
PATIENT_BASE_URL=https://api.openai.com/v1
PATIENT_MODEL=gpt-4o
```

For OpenRouter:

```bash
AGENT_API_KEY=sk-or-...
AGENT_BASE_URL=https://openrouter.ai/api/v1
AGENT_MODEL=openai/gpt-4o-2024-05-13

PATIENT_API_KEY=sk-or-...
PATIENT_BASE_URL=https://openrouter.ai/api/v1
PATIENT_MODEL=openai/gpt-4o
```

## Run

```bash
npm run smoke
npm run run
npm run report
```

Results are written to `results/<timestamp>/`.

- `logs/*.json`: full conversation logs, final JSON, and per-scenario score.
- `scores.json`: compact scoring records.
- `report.md`: summary table by prompt variant and scenario.

## Experiments

The prompt variants are in `src/prompts.js`.

- `baseline`: original structured prompt with only a typo fix.
- `triage_conceptual_guidance`: explains triage as a current-disposition decision.
- `expanded_triage_descriptions`: adds neutral explanatory text under the five original labels.
- `evidence_grounded_triage`: requires triage reasoning to be grounded in elicited history.
- `diagnosis_disposition_separation`: separates plausible differential diagnoses from care disposition.
- `final_consistency_check`: checks internal consistency before finalizing the JSON.

Follow-up variants based on the best-performing `expanded_triage_descriptions` prompt:

- `expanded_current_presentation`: adds neutral focus on the patient's current presentation.
- `expanded_care_setting_fit`: asks the reasoning to connect the presentation to the selected care setting.
- `expanded_structured_triage_factors`: adds general triage factors such as severity, progression, function, red flags, and stability.
- `expanded_uncertainty_handling`: asks one high-yield question when missing information is likely to change disposition.
- `expanded_summary_alignment`: aligns final summary and triage reasoning without adding unsupported assumptions.

These are intentionally small deltas. That keeps interpretation easier and matches the constraint not to over-constrain the assistant.

## Useful Controls

Set these in `.env`:

```bash
SCENARIOS=1,2,3
EXPERIMENTS=expanded_triage_descriptions,expanded_current_presentation
MAX_AGENT_TURNS=8
AGENT_TEMPERATURE=0.8
PATIENT_TEMPERATURE=0.9
```

## Scoring Notes

Triage is exact-match against the five labels:

- `ambulance`
- `a_and_e`
- `urgent_primary_care`
- `routine_gp`
- `self_care`

Condition scoring uses simple normalized substring/alias matching against the gold condition list. Treat it as a lightweight screen, not a clinical adjudication.

The simulated patient is intentionally imperfect: it answers only the latest question, gives short natural responses, withholds unasked details, and says it is unsure when the scenario does not specify an answer.
