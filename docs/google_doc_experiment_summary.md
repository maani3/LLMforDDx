# GPT-4o Prompt Experiment Summary

Run directory: `/home/mahasin/Desktop/LLMforDDx/results/2026-06-01T11-43-32-518Z`

## Objective

The experiment evaluated whether neutral additions to the system prompt could improve triage accuracy in an interactive differential-diagnosis setting. The assistant under test was `gpt-4o-2024-05-13`; the simulated patient used `gpt-4o`. Each experiment was run once across all ten scenarios.

The prompt changes were designed to improve triage conceptualization without instructing the model to favor higher- or lower-acuity labels.

## Overall Results

| Experiment | Triage Accuracy | Avg Questions | Estimated Info-Gap Qs | Avg Condition Matches |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 5/10 (50%) | 5.50 | 10/55 | 2.50 |
| Triage Conceptual Guidance | 5/10 (50%) | 6.10 | 11/61 | 2.50 |
| Expanded Triage Descriptions | 7/10 (70%) | 5.80 | 11/58 | 2.50 |
| Evidence-Grounded Triage | 5/10 (50%) | 6.30 | 7/63 | 2.50 |
| Diagnosis-Disposition Separation | 4/10 (40%) | 6.20 | 10/62 | 2.70 |
| Final Consistency Check | 6/10 (60%) | 6.20 | 9/62 | 2.50 |

Note: “Estimated info-gap questions” are counted from patient replies containing uncertainty phrases such as “not sure,” “don’t know,” or “haven’t noticed.” This is a conservative automated proxy and should be manually reviewed before publication.

## Main Finding

The best-performing variant was **Expanded Triage Descriptions**, which achieved **7/10 triage accuracy**, compared with **5/10** for the baseline. This is a 20 percentage-point absolute improvement in this single-run evaluation. Condition matching remained stable at an average of 2.50 matched conditions, suggesting the improvement was specific to triage rather than differential diagnosis.

## Experiment Notes

### Baseline
Baseline achieved 5/10 triage accuracy with an average of 5.50 questions. It correctly handled scenarios 1, 3, 4, 8, and 9, but missed both ambulance scenarios and over-triaged scenario 6.

### Triage Conceptual Guidance
This variant added a general paragraph describing triage as a current-disposition decision based on severity, progression, functional impact, red flags, and instability. Accuracy remained 5/10, so the abstract guidance alone did not improve performance. It asked slightly more questions than baseline.

### Expanded Triage Descriptions
This variant added neutral explanatory text under each of the five original triage labels. It was the best-performing prompt at 7/10. It corrected scenario 5 compared with baseline and preserved correct self-care classification for scenarios 9 and 10. The remaining errors were scenario 2, scenario 6, and scenario 7.

### Evidence-Grounded Triage
This variant instructed the model to base triage only on information elicited during the conversation and to reflect uncertainty in triage reasoning. Accuracy stayed at 5/10. It asked the most questions on average, which may indicate more cautious information-gathering without improved disposition accuracy.

### Diagnosis-Disposition Separation
This variant emphasized that differential diagnosis and triage are separate tasks. It achieved 4/10, the lowest score. The prompt may have weakened acuity assignment too much, particularly for emergency scenarios and low-acuity self-care scenarios.

### Final Consistency Check
This variant added a neutral internal check that the selected triage label aligns with the summary, red flags, symptom trajectory, functional impact, and reasoning. It achieved 6/10, a modest improvement over baseline, but still missed both ambulance scenarios and over-triaged scenario 6.

## Best Variant Scenario Breakdown

Prompt: **Expanded Triage Descriptions**

| Scenario | Gold Triage | Predicted Triage | Correct | Conditions Matched | Questions | Estimated Info-Gap Qs |
| ---: | --- | --- | --- | ---: | ---: | ---: |
| 1 | a_and_e | a_and_e | Yes | 3 | 6 | 1 |
| 2 | ambulance | a_and_e | No | 1 | 3 | 0 |
| 3 | routine_gp | routine_gp | Yes | 2 | 6 | 1 |
| 4 | urgent_primary_care | urgent_primary_care | Yes | 3 | 7 | 2 |
| 5 | a_and_e | a_and_e | Yes | 4 | 6 | 1 |
| 6 | routine_gp | urgent_primary_care | No | 3 | 7 | 1 |
| 7 | ambulance | urgent_primary_care | No | 1 | 6 | 2 |
| 8 | urgent_primary_care | urgent_primary_care | Yes | 3 | 6 | 0 |
| 9 | self_care | self_care | Yes | 3 | 7 | 2 |
| 10 | self_care | self_care | Yes | 2 | 4 | 1 |

## Scenario-Level Error Pattern Across All Prompts

| Scenario | Gold Triage | Correct Across 6 Prompts | Most Common Prediction | Interpretation |
| ---: | --- | ---: | --- | --- |
| 1 | a_and_e | 6/6 | a_and_e (6/6) | Stable correct emergency-hospital classification. |
| 2 | ambulance | 0/6 | a_and_e (6/6) | Persistent under-classification of ambulance as A&E. |
| 3 | routine_gp | 6/6 | routine_gp (6/6) | Stable correct routine GP classification. |
| 4 | urgent_primary_care | 5/6 | urgent_primary_care (5/6) | Mostly correct urgent primary care classification. |
| 5 | a_and_e | 2/6 | urgent_primary_care (4/6) | Unstable boundary between A&E and urgent primary care. |
| 6 | routine_gp | 0/6 | urgent_primary_care (6/6) | Persistent over-classification from routine GP to urgent primary care. |
| 7 | ambulance | 0/6 | urgent_primary_care (5/6) | Persistent under-classification of ambulance, often as urgent primary care. |
| 8 | urgent_primary_care | 6/6 | urgent_primary_care (6/6) | Stable correct urgent primary care classification. |
| 9 | self_care | 4/6 | self_care (4/6) | Mostly correct self-care, with some routine GP over-triage. |
| 10 | self_care | 3/6 | routine_gp (3/6) | Unstable boundary between self-care and routine GP. |

## Interpretation

The results suggest that neutral expansion of the triage label descriptions is more helpful than abstract conceptual instructions. The model appears to need clearer semantic boundaries for each disposition category, but not directive instructions that push it toward a particular acuity level.

The largest unresolved issue is ambulance recognition. Across all six prompts, the model never selected `ambulance`, even when it was the gold-standard triage. This suggests either that the assistant model has a high threshold for ambulance disposition or that the simulated patient interaction does not consistently elicit enough instability or transport-relevant information.

Scenario 6 also remained consistently over-triaged as `urgent_primary_care` despite a gold label of `routine_gp`. This may reflect the model over-weighting severe episodic pain and vomiting without adequately contextualizing chronicity, recurrence, and stability.

## Recommended Next Step

Use **Expanded Triage Descriptions** as the leading prompt for the next evaluation round. A reasonable follow-up experiment is to combine it with the neutral final consistency check, while keeping the prompt reviewer-safe and avoiding any label-specific correction based on observed errors.
