# Demo personas (owner: Dylan)

The fictional cast used everywhere in the prototype: seeded data, screens, the
demo script and the deck. **Everyone uses these names and situations exactly**,
so the story matches across every screen.

Status: **locked.** Every role has a name and every persona has a profile. To
rename someone or change the feature a persona demonstrates, ask Dylan first, because
the names appear in seed data, screens, the demo script and the deck.

Rules: fictional people only. Use the fictional clinic "Riverside Home Program"
(from the wireframes). No real chain, clinic or staff names.

## Patients

| Name      | Situation from the wireframes                                                            | Feature this persona demonstrates                                                  |
| --------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Maria G.  | New patient, week 3. High risk: 3 short treatments, fluid removal down 20%, drain alarms | Main demo journey: flag, nurse call, task closed. Later: supplies and Trip Planner |
| Robert K. | 14 months on PD. High risk: 2 skipped treatments, rising drain alarms                    | Established-patient flag, or "not at risk" dismissal                               |
| Ana P.    | 8 months. Medium risk: late reorder, 1 skipped treatment                                 | Link between supplies and missed treatments                                        |
| Tom L.    | 2 years. Medium risk: fluid removal trending down, task overdue                          | Day-5 escalation to the clinic manager                                             |
| Omar F.   | Day 27. High risk: 2 skipped nights                                                      | New-patient early warning                                                          |
| Dev S.    | Day 42. Medium risk: alarms up after a prescription change                               | Baseline reset after a prescription change                                         |
| Lena W.   | Day 8. On track                                                                          | What "good" looks like                                                             |
| Jamal R.  | Day 63. Medium risk: low stock, late reorder                                             | Smart reorder                                                                      |
| Ben W.    | Day 85. On track                                                                         | The day-90 handoff                                                                 |

## Staff and other roles

| Role                                 | Name                             | Notes                                                          |
| ------------------------------------ | -------------------------------- | -------------------------------------------------------------- |
| Clinic PD nurse                      | J. Alvarez (from the wireframes) | Signed-in nurse on the clinic screens                          |
| Clinic manager                       | L. Li                            | Receives day-5 escalations                                     |
| Transitional care nurse              | J. Kim                           | Phase 2                                                        |
| Vantive supply and travel specialist | A. Li                            | Phase 2                                                        |
| Care partner                         | J. Burnham                       | Maria G.'s adult daughter, the main new patient's care partner |

L. Li and A. Li are different people with no relation. Always use the initial so
they aren't confused.

## Profile template (one per persona)

```
### <Name>
- Role / segment:
- Age range:
- Time on PD and therapy type:
- Care partner:
- Goals:
- Frustrations:
- Tech comfort:
- Appears in: <modules and demo steps>
- Seed data notes: <treatment pattern, alarms, supplies, trips>
```

## Profiles

The name, situation and feature for each persona come from the tables above. The
other details (age, goals, frustrations, tech comfort) are illustrative starting
values chosen to fit each situation and the PRD's working segments. They are not
taken from research data, so check them against the segment work and interviews
and change anything that doesn't fit. Seed data notes describe each persona's own
simulated pattern only.

All patients use automated PD (APD) on a connected cycler overnight, because the v1
pilot covers patients on connected cyclers.

### Patients

#### Maria G.

- Role / segment: New patient, first 90 days on home PD. High risk.
- Age range: 55–64
- Time on PD and therapy type: Week 3. Automated PD (APD) on a cycler overnight.
- Care partner: Her adult daughter, J. Burnham, who lives nearby and helps with
  setup on weeknights.
- Goals: Keep working part time, feel confident doing treatments without calling
  the clinic, and visit her sister out of state this summer.
- Frustrations: Drain alarms wake her at night and she isn't sure what she's doing
  wrong. She's embarrassed to admit she has cut treatments short and worries the
  nurse will think she's failing.
- Tech comfort: Medium. Uses her phone daily for messages and photos, but new apps
  make her nervous, so she needs plain words and big buttons.
- Appears in:
  - Clinic: top of the nurse risk list (flag with top reasons), then patient
    detail, nurse call and task closed. This is the main demo journey.
  - Clinic: referral to the transitional care nurse, J. Kim (Phase 2).
  - Patient app: home screen and the check-in after the nurse's call.
  - Later: supply reorder and Trip Planner (Vantive, Phase 2).
- Seed data notes:
  - Days 1–14: treatments mostly complete and fluid removal steady. This sets her
    own baseline.
  - Days 15–21: 3 shortened treatments, fluid removal down about 20% from her own
    baseline, and drain alarms rising night by night.
  - No skipped treatments (that pattern belongs to Omar F.).
  - Supplies on track for now, leaving room for a reorder and a trip request later.

#### Robert K.

- Role / segment: Established patient. High risk.
- Age range: 65–74
- Time on PD and therapy type: 14 months. APD on a cycler overnight.
- Care partner: None. He lives alone and manages treatment himself.
- Goals: Keep the daily routine he has built and stay out of the clinic as much as
  possible.
- Frustrations: Rising drain alarms break his sleep, and some nights he skips
  treatment rather than deal with them.
- Tech comfort: Low. Uses a basic phone and prefers a call from the nurse.
- Appears in:
  - Clinic: risk list as an established-patient flag. The nurse either calls him
    or dismisses the flag as "not at risk" with a reason.
- Seed data notes:
  - Months of steady, complete treatments set his baseline.
  - Last 10 days: 2 skipped treatments and drain alarms rising.
  - Supplies on track.

#### Ana P.

- Role / segment: Established patient. Medium risk.
- Age range: 35–44
- Time on PD and therapy type: 8 months. APD on a cycler overnight.
- Care partner: Her partner, who helps when she works late shifts.
- Goals: Fit treatment around shift work without it taking over her week.
- Frustrations: Reordering supplies is easy to forget when her schedule changes.
- Tech comfort: Medium. Uses apps daily but doesn't want another thing to check.
- Appears in:
  - Clinic: risk list, where the reasons link a late reorder to a missed
    treatment.
  - Patient app: supplies left and reorder (Phase 2).
- Seed data notes:
  - Reorder placed 4 days late.
  - 1 skipped treatment on a night her supplies ran low.
  - Otherwise complete treatments and steady fluid removal.

#### Tom L.

- Role / segment: Established patient. Medium risk.
- Age range: 75–84
- Time on PD and therapy type: 2 years. APD on a cycler overnight.
- Care partner: His wife, who helps with setup.
- Goals: Stay independent at home.
- Frustrations: Doesn't like phone calls and often misses them.
- Tech comfort: Low. His wife handles most phone and app tasks.
- Appears in:
  - Clinic: risk list with an overdue task. On day 5 the task escalates to the
    clinic manager, L. Li.
- Seed data notes:
  - Fluid removal trending slowly down over the last 4 weeks.
  - Treatments complete, with no skipped nights.
  - Nurse task open for more than 5 days, so it shows as escalated.

#### Omar F.

- Role / segment: New patient, first 90 days. High risk.
- Age range: 25–34
- Time on PD and therapy type: Day 27. APD on a cycler overnight.
- Care partner: His brother, who stays over some weekends.
- Goals: Get back to full-time work and his social life.
- Frustrations: Feels tied to the machine every night.
- Tech comfort: High. Expects the app to be quick and to the point.
- Appears in:
  - Clinic: risk list as a new-patient early warning, using the tighter first-90-day
    thresholds.
- Seed data notes:
  - Complete treatments for his first 3 weeks.
  - 2 skipped nights this week.
  - No drain alarm pattern (that belongs to Maria G. and Robert K.).

#### Dev S.

- Role / segment: New patient, first 90 days. Medium risk.
- Age range: 45–54
- Time on PD and therapy type: Day 42. APD on a cycler overnight.
- Care partner: His wife.
- Goals: Trust that his new prescription is right for him.
- Frustrations: More alarms since the prescription changed, and he isn't sure
  whether that's expected.
- Tech comfort: High.
- Appears in:
  - Clinic: risk list, then a baseline reset after the prescription change.
- Seed data notes:
  - Prescription changed on day 35.
  - Alarms up from day 35 onward. Before that, steady and complete.
  - After the nurse resets his baseline, his risk drops back.

#### Lena W.

- Role / segment: New patient, first 90 days. On track.
- Age range: 25–34
- Time on PD and therapy type: Day 8. APD on a cycler overnight.
- Care partner: Her roommate, who helped with training.
- Goals: Learn the routine quickly.
- Frustrations: There is a lot to remember in the first weeks.
- Tech comfort: High.
- Appears in:
  - Clinic: risk list as an on-track patient, showing what "good" looks like.
  - Patient app: an example of the home screen when everything is on track.
- Seed data notes:
  - Every treatment complete, fluid removal steady, no alarms.
  - Supplies on track.

#### Jamal R.

- Role / segment: New patient, first 90 days. Medium risk.
- Age range: 45–54
- Time on PD and therapy type: Day 63. APD on a cycler overnight.
- Care partner: His sister.
- Goals: Never run out of supplies.
- Frustrations: Finds the reorder process confusing and puts it off.
- Tech comfort: Medium.
- Appears in:
  - Clinic: risk list with low stock as a reason.
  - Patient app: supplies left and one-tap reorder (Phase 2).
  - Vantive console: the incoming reorder (Phase 2).
- Seed data notes:
  - About 4 days of supplies left.
  - Reorder late.
  - Treatments complete so far.

#### Ben W.

- Role / segment: New patient, nearing the end of the first 90 days. On track.
- Age range: 55–64
- Time on PD and therapy type: Day 85. APD on a cycler overnight.
- Care partner: His husband.
- Goals: Keep going steadily once the extra new-patient support ends.
- Frustrations: Worries about losing support at day 90.
- Tech comfort: Medium.
- Appears in:
  - Clinic: risk list as on track, with the day-90 handoff.
- Seed data notes:
  - Steady, complete treatments and steady fluid removal since the start.
  - No alarms of note, supplies on track.

### Care partner

#### J. Burnham

- Role / segment: Care partner for Maria G.
- Age range: 25–34
- Relationship: Maria's adult daughter. Lives nearby and helps with setup on
  weeknights.
- Goals: Help her mom without needing to be there every night.
- Frustrations: Only hears about problems after the fact.
- Tech comfort: High.
- Appears in:
  - Patient app: care partner view of Maria's home screen.
  - Clinic: the nurse can record whether they reached Maria or J. Burnham.
- Seed data notes: No data of her own. She sees Maria's data with Maria's consent.

### Staff

#### J. Alvarez

- Role: Clinic PD nurse at Riverside Home Program. The signed-in nurse on the
  clinic screens.
- Goals: See who is drifting before it's too late, and know what to do first.
- Frustrations: Clues sit in separate systems, with no ranking of who needs help.
- Appears in: risk list, patient detail, nurse call, tasks and outcome log.

#### L. Li

- Role: Clinic manager at Riverside Home Program.
- Goals: Make sure no high-risk patient waits too long.
- Appears in: escalations on day 5 of an open task (Tom L.).

#### J. Kim

- Role: Transitional care nurse (Phase 2).
- Goals: Support high-risk new patients early.
- Appears in: referrals for high-risk new patients, such as Maria G.

#### A. Li

- Role: Vantive supply and travel specialist (simulated, Phase 2).
- Goals: Get supplies to patients on time, at home and when they travel.
- Appears in: Vantive console, incoming reorders (Jamal R.) and travel orders
  (Maria G.).
