# Demo personas (owner: Dylan)

The fictional cast used everywhere in the prototype: seeded data, screens, the
demo script and the deck. **Everyone uses these names and situations exactly**,
so the story matches across every screen.

Status: **starting list only.** The patient names below are the placeholders from
the "Nurse view (v1, P0)" wireframes on the Miro board. Dylan owns this file:
rename anyone, align each persona with the segment work and interviews, and fill
in the profile fields. Keep each persona demonstrating the same feature unless the
team agrees to change it.

Rules: fictional people only. Use the fictional clinic "Riverside Home Program"
(from the wireframes). No real chain, clinic or staff names.

## Patients

| Name (placeholder) | Situation from the wireframes                                                            | Feature this persona demonstrates                                                     |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Maria G.           | New patient, week 3. High risk: 3 short treatments, fluid removal down 20%, drain alarms | Main demo journey: flag, nurse call, task closed. Later: supplies and Trip Planner    |
| Robert K.          | 14 months on PD. High risk: 2 skipped treatments, rising drain alarms                    | Established-patient flag, or "not at risk" dismissal                                  |
| Ana P.             | 8 months. Medium risk: late reorder, 1 skipped treatment                                 | Link between supplies and missed treatments                                           |
| Tom L.             | 2 years. Medium risk: fluid removal trending down, task overdue                          | Day-5 escalation to the clinic manager                                                |
| Omar F.            | Day 27. High risk: 2 skipped nights                                                      | New-patient early warning                                                             |
| Dev S.             | Day 42. Medium risk: alarms up after a prescription change                               | Baseline reset after a prescription change                                            |
| Lena W.            | Day 8. On track                                                                          | What "good" looks like                                                                |
| Jamal R.           | Day 63. Medium risk: low stock, late reorder                                             | Smart reorder                                                                         |
| _(rename)_         | Day 85. On track                                                                         | The day-90 handoff. Placeholder name on the board matched a team member's, so rename. |

## Staff and other roles

| Role                                 | Name                             | Notes                      |
| ------------------------------------ | -------------------------------- | -------------------------- |
| Clinic PD nurse                      | J. Alvarez (from the wireframes) |                            |
| Clinic manager                       | TODO                             | Receives day-5 escalations |
| Transitional care nurse              | TODO                             | Phase 2                    |
| Vantive supply and travel specialist | TODO                             | Phase 2                    |
| Care partner                         | TODO                             | For the main new patient   |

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

Maria G. is filled in as a worked example. The situation and feature come from the
patient table. The other details are suggested starting values, so check them
against the segment work and interviews and change anything that doesn't fit.
Add one profile below for each persona in the tables above.

### Maria G. (example)

- Role / segment: New patient, first 90 days on home PD. High risk.
- Age range: 55–64
- Time on PD and therapy type: Week 3. Automated PD (APD) on a cycler overnight.
- Care partner: Her adult daughter, who lives nearby and helps with setup on
  weeknights (name to be added in the Staff and other roles table).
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
  - Patient app: home screen and the check-in after the nurse's call.
  - Later: supply reorder and Trip Planner (Vantive, Phase 2).
- Seed data notes:
  - Days 1–14: treatments mostly complete and fluid removal steady. This sets her
    own baseline.
  - Days 15–21: 3 shortened treatments, fluid removal down about 20% from her own
    baseline, and drain alarms rising night by night.
  - No skipped treatments (that pattern belongs to Omar F.).
  - Supplies on track for now, leaving room for a reorder and a trip request later.
