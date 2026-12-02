# Journeys (assigned to Theo)

The journeys, bottlenecks, fixes and swimlanes live on the Miro board:
https://miro.com/app/board/uXjVETcmbTk=/

| Journey                                | Miro frame                                       | Main persona                 |
| -------------------------------------- | ------------------------------------------------ | ---------------------------- |
| 1. Home PD nurse managing a caseload   | "Journey 1: Home PD nurse managing a caseload"   | Clinic PD nurse              |
| 2. New patient's first 90 days at home | "Journey 2: New patient's first 90 days at home" | New patient and care partner |
| 3. Patient planning a trip             | "Journey 3: Patient planning a trip"             | Established patient          |

Also on the board: "Today: who does what, and where it breaks", "With the engine:
where each module steps in", KPI frames, the implementation roadmap and the
wireframes ("Nurse view (v1, P0)", "Patient MyPD (Phase 2, P1)").

This file is the text version of each journey map as it is today, before the
engine, copied from the board on 2026-12-01. Each journey lists its steps, then
its problems (the breaks, B1 to B3). "Fixed by" points to the requirement IDs in
[trace.md](trace.md). Feeling scores run from 1 (stressed) to 5 (confident) and
are the team's read of the evidence, still to be confirmed in the Emory
interviews.

## Journey 1: Home PD nurse managing a caseload

### Steps

| Step                        | Phase              | What they do                                                         | Who's involved                               | Feeling | What they're thinking                | Break |
| --------------------------- | ------------------ | -------------------------------------------------------------------- | -------------------------------------------- | ------- | ------------------------------------ | ----- |
| 1. Review overnight data    | Start of day       | Opens the Sharesource dashboard and scans each patient's treatments  | Nurse, alone                                 | 3       | "Who actually needs me today?"       |       |
| 2. Triage and prioritize    | Start of day       | Picks who to call by judgment; cross-checks EHR, voicemail, Telecare | Nurse; Telecare nurse (first 90 days)        | 2       | "Hope I'm not missing someone quiet" | B1    |
| 3. Call and troubleshoot    | Act on it          | Calls priority patients; pushes prescription changes via Sharesource | Patient and care partner; nephrologist       | 3       | "Good, we caught that one"           | B2    |
| 4. Sort out supplies        | Act on it          | Hears about shortages secondhand; routes orders to Vantive           | Patient; Vantive customer care, driver       | 2       | "Not clinical, but it lands on me"   | B3    |
| 5. Visit and monthly review | Follow up          | Monthly clinic visit and labs; home visit at the start, then yearly  | Nephrologist; dietitian, social worker       | 4       | "Now I really see how they're doing" |       |
| 6. Document and report      | Follow up          | Charts calls and changes in the EHR; updates the care plan           | Nurse; clinic manager                        | 2       | "Same information, typed twice"      | B3    |
| 7. A patient slips          | When it goes wrong | Learns of peritonitis or admission; plans retraining or transfer     | Nephrologist, hospital team; patient, family | 1       | "Could I have caught this earlier?"  | B2    |

### Problems

**B1: Can't see who's drifting** (step 2, triage and prioritize)

- What breaks: the nurse sees treatments that already went wrong, not who is drifting toward dropout, so quiet decliners get missed.
- Why: missing information. Sharesource flags single skipped or short treatments and doesn't rank risk.
- Evidence: Vantive's Sharesource page (deck p. 6). Over 30% of PD patients move in-center within 2 years, and DaVita built its own machine-learning model to predict it (DaVita 2026).
- Strength: moderate.
- Fixed by: J1-B1-a, J1-B1-b, J1-B1-c.

**B2: Help arrives late** (steps 3 and 7, acting in time)

- What breaks: help arrives after the patient is already slipping.
- Why: timing. Nothing turns an early warning into a call or visit within days.
- Evidence: nurse action within 5 days of a flag is linked to about 15% lower transfer risk over the next 2-3 months (DaVita 2026, company-reported).
- Strength: moderate. The DaVita link is company-reported, and the trials come from a different setting.
- Fixed by: J1-B2-a to J1-B2-e.

**B3: Clues in separate systems** (steps 4 and 6, supplies and documentation)

- What breaks: clues about a struggling patient sit in different places, and the nurse has to stitch them together.
- Why: handoff between systems. Cycler data, the EHR and supply orders aren't connected, and the team is stretched.
- Evidence: cycler data doesn't reach the EHR (deck p. 11). Unused supplies aren't linked to missed therapy (deck p. 14, assumption 7). 47.5% of nephrology nurses are over 50 and 17% plan to leave their current job within a year (ANNA 2018, via Healio).
- Strength: moderate. The time cost is an assumption.
- Fixed by: J1-B3-a.

Also in this journey, outside the breaks: J1-X-a and J1-X-b (baseline reset after a prescription change: the engine logic, and the screen that shows it).

## Journey 2: New patient's first 90 days at home

### Steps

| Step                          | Phase                    | What they do                                                                      | Who's involved                                           | Feeling | What they're thinking                      | Break |
| ----------------------------- | ------------------------ | --------------------------------------------------------------------------------- | -------------------------------------------------------- | ------- | ------------------------------------------ | ----- |
| 1. Finish training, go home   | Weeks 1-2: Going home    | Completes 5-8 days of nurse training; sets up the cycler alone for the first time | Patient and care partner; PD nurse                       | 3       | "Can I really do this without the nurse?"  |       |
| 2. First delivery arrives     | Weeks 1-2: Going home    | Receives weeks of heavy boxes; finds space to store them                          | Patient and care partner; Vantive driver                 | 2       | "Where do I put all of this?"              | B1    |
| 3. Nightly treatments         | Weeks 2-6: Settling in   | Runs the cycler every night; handles alarms and calls the 24/7 line               | Patient and care partner; Vantive tech support, Telecare | 2       | "Another alarm in the middle of the night" | B2    |
| 4. Count and reorder supplies | Weeks 2-6: Settling in   | Counts boxes by hand; reorders through customer care                              | Patient and care partner; Vantive customer care          | 2       | "Did I order enough?"                      | B1    |
| 5. Monthly clinic visit       | Weeks 6-12: On their own | Labs and exit site check; technique review                                        | PD nurse; nephrologist                                   | 4       | "Good to hear I'm doing okay"              |       |
| 6. Support fades              | Weeks 6-12: On their own | Telecare and outreach end at day 90; calls the clinic only when something's wrong | Patient and care partner; PD nurse, by phone             | 2       | "Who do I call now?"                       | B3    |
| 7. Skips or struggles         | When it goes wrong       | Shortens or skips treatments; infection, hospital stay or switch to in-center     | Patient and family; nurse, nephrologist, hospital        | 1       | "Maybe in-center would be easier"          |       |

### Problems

**B1: Supply burden at home** (steps 2 and 4, supplies at home)

- What breaks: storing, counting and reordering heavy supplies wears patients and care partners down.
- Why: effort. The routine is manual and lands on the household.
- Evidence: supplies and storage space are a top barrier (IM-HOME, AJKD 2024, deck p. 7). Lack of storage space is associated with transfer to hemodialysis (cited in Saudi Med J 2025). Psychosocial factors were 63% of the controllable factors behind PD dropout (Torres et al., AJMS 2020, 83 patients, one program).
- Strength: moderate.
- Fixed by: J2-B1-a to J2-B1-e (supply estimate, one-tap reorder, automatic reorder, and the two care partner requirements).

**B2: Early skips unnoticed** (step 3, nightly treatments)

- What breaks: early skipped or shortened treatments build up before anyone acts.
- Why: missing information and timing. Habits form in the first weeks, while contact is mostly reactive.
- Evidence: about 30% of new patients are non-adherent in the first month (Baxter, n=399, deck p. 7). Gaps between prescribed and delivered APD were found only through remote monitoring (Firanek et al., NDT 2017, cited by Vantive).
- Strength: moderate.
- Fixed by: J2-B2-a, J2-B2-b.

**B3: Support drops off** (step 6, support fades)

- What breaks: support drops after training, then again at day 90, while risk stays high all year.
- Why: handoff. Telecare and Vantive's new-patient outreach both stop at day 90, and nothing picks up after.
- Evidence: both programs cover only the first 90 days (Vantive). Vantive reports 72% lower first-90-day dropout in enrolled clinics (company data), so support seems to work while it lasts. Over 40% of PD failures happen in year one (Int J Nephrol 2015). Nurse-assisted PD had lower transfer risk than family-assisted PD (HR 0.85, n=6,155, Am J Nephrol 2018, deck p. 18).
- Strength: moderate to strong.
- Fixed by: J2-B3-a, J2-B3-b.

Also in this journey, outside the breaks: J2-X-a (coded exit reasons) and J2-X-b (consent withdrawal).

## Journey 3: Patient planning a trip

### Steps

| Step                             | Phase   | What they do                                                                                      | Who's involved                               | Feeling | What they're thinking                                | Break |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------- | ---------------------------------------------------- | ----- |
| 1. Decide to go                  | Plan    | Wants to visit family or travel; weighs whether it's worth the hassle                             | Patient; care partner                        | 3       | "Can I even do this on PD?"                          | B1    |
| 2. Clear it with the care team   | Plan    | Tells the nurse the dates and destination; gets nephrologist sign-off                             | PD nurse; nephrologist                       | 3       | "Hope I asked early enough"                          |       |
| 3. Order supplies to destination | Prepare | Calls the Vantive Travel Club; works out quantities by hand; checks the hotel will store boxes    | Travel Club specialist; hotel or host        | 2       | "So much back and forth"                             | B2    |
| 4. Get ready to leave            | Prepare | Gets the airline letter from the nurse; packs the cycler and backup kit; confirms boxes arrived   | PD nurse; airline                            | 2       | "What if the boxes don't arrive?"                    | B3    |
| 5. Travel and treat away         | Travel  | Gets the cycler through the airport; sets up in an unfamiliar room; calls the 24/7 line on alarms | Airline and TSA; hotel; Vantive tech support | 4       | "Relief if supplies are there, panic if they're not" |       |
| 6. Return home                   | Return  | Deals with leftover boxes; restarts home deliveries; updates the nurse on treatments              | PD nurse; Vantive delivery                   | 4       | "Worth it, or never again?"                          |       |

### Problems

**B1: Gives up on travel** (step 1, decide to go)

- What breaks: some patients give up on travel before they start.
- Why: trust. Fear of something going wrong away from home outweighs the trip.
- Evidence: patients in a Saudi study ranked the inability to travel as dialysis's biggest downside (Saudi Med J 2025). Forum reports of damaged cyclers leading patients to stop traveling (anecdotal).
- Strength: weak to moderate. The share of patients who skip travel is unknown.
- Fixed by: J3-B1-a.

**B2: Manual, weeks of notice** (step 3, order supplies to destination)

- What breaks: getting supplies to the destination is a phone-and-paperwork process that needs weeks of notice.
- Why: effort and timing. A specialist coordinates each trip by hand, and nothing is sized from the patient's own data.
- Evidence: Vantive's Travel Club asks for as much notice as possible, and 1 to 3 months for cruises. Industry lead times run 2 weeks domestic to 10 weeks international (Fresenius 2025). Travel is coordinated by hand (deck p. 15).
- Strength: strong for the process. The burden on patients is an assumption.
- Fixed by: J3-B2-a, J3-B2-b.

**B3: Can't see if supplies arrive** (step 4, get ready to leave)

- What breaks: patients leave without knowing their supplies will be there.
- Why: missing information and trust. The patient has to chase delivery confirmation themselves.
- Evidence: Vantive asks patients to confirm delivery before departing, and its specialist confirms whether each destination is supported (Travel Club FAQ). Live tracking (Pinpoint) for home deliveries was announced in March 2026 (Vantive). Whether it covers travel orders is unknown.
- Strength: moderate. How often deliveries fail is an assumption.
- Fixed by: J3-B3-a, plus the care partner alerts in J2-B1-d.

Also in this journey, outside the breaks: J3-X-a (nurse approves the trip and airline letter, step 2 and step 4) and J3-X-b (leftover supplies counted into the next delivery, step 6).
