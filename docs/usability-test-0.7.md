# Usability test protocol, version 0.7

This protocol measures the success metrics of the 0.7 roadmap (section 7) with real users. Run it twice: once
on version 0.6.0 (the live site, as the baseline) and once on the 0.7.0 beta (a deploy preview), with
different people of the same kind, so the two can be compared. It can be combined with the beta test in
docs/roadmap-0.7-phase4.md: the tasks below are the same.

## What is measured

| Metric (roadmap target) | How |
| --- | --- |
| Time to a first model (under 5 minutes) | From the first click on New model to four concepts and four relationships, task 2. |
| Time to a first simulation (under 8 minutes) | From opening the app to a completed run with one scenario, tasks 1 to 3. |
| Tasks completed without help (90 %) | Each task scored 2 (done alone), 1 (done after a hint) or 0 (not done). |
| Correct reading of results | Task 3: the tester says how each run ended and which concepts moved most; scored right or wrong. |
| Satisfaction | System Usability Scale (SUS, ten statements on a 1-5 scale) after the session. |

## Participants

Five to eight per round. For each round: two or three first-time users (for example MSc students in
environmental or social science, no FCM experience), two or three people who have built a map before, and if
possible one keyboard or screen-reader user. Nobody takes part in both rounds.

## Session (about 45 minutes)

1. **Introduction (5 min).** Purpose: testing the tool, not the person. Consent for notes and screen recording.
   Ask the tester to think aloud. Note browser, device and screen size.
2. **Tasks (30 min).** Read each task aloud, start the timer, do not help unless the tester is stuck for two
   minutes; then give one hint and score 1.
   1. Open the example model and say in a sentence what it is about.
   2. Make a new model with the concepts Rain, Crop yield, Farm income and Irrigation, and four
      relationships between them that make sense to you.
   3. Run the baseline and one scenario in which Rain is low. Say how each run ended and which concepts
      changed most.
   4. Save the model as a file, open it again, and check that the result is the same.
   5. Undo your last two changes. Move three concepts together and line them up.
   6. Using only the keyboard: open My models, open the example and rename one concept.
   7. On a tablet or phone: open the model and read the scenario results.
3. **Questionnaire (5 min).** SUS, and three open questions: what was easiest, what was most confusing, what
   was missing.
4. **Close (5 min).** Thank the tester; note anything said after the recording stopped.

## Recording sheet (one row per tester)

| Tester | Round | Experience | Browser / device | T1 | T2 (min) | T3 (min) | T3 reading right | T4 | T5 | T6 | T7 | SUS | Errors seen | Unclear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | | | | | | | |

## Analysis

Report the median and range of the times for tasks 2 and 3, the share of tasks done alone, the share of
correct readings and the mean SUS score, per round. With five to eight testers per round these are
descriptive: say what changed and why, not whether it is significant. List every defect with how many testers
met it; a defect is release-blocking when work can be lost, a result is wrong or a core task cannot be done.
