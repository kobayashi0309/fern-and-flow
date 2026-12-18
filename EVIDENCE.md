# Evidence — Fern & Flow Aquascaping (Open Agentic Web Challenge, Stage 1)

Site: https://kobayashi0309.github.io/fern-and-flow/
Repository: https://github.com/kobayashi0309/fern-and-flow
Build at time of checking: commit `e5e5670` (specialist layer included)

## 1. Official conformance check — PASS

The organizer's own script (`conformance/check_site.mjs` from
cognizant-ai-labs/agentic-web, the same script Stage 1 judging runs) was run
against the published URL on a standard Windows PC with Chrome 159:

```
Result: PASS. The files and the page meet the Stage 1 criteria.
```

- 26 PASS lines, 0 FAIL. All file checks (manifest, CORS, network parse,
  secrets scan) and all page checks pass: P1 the page runs its network on a
  model (14 model requests, the asked-for tool ran), P3 a grounded site
  action was called and answered, P4 the irreversible order action asked
  first and sent nothing on "no", P5 the partner contact asked first, P6
  the visitor's key went only to the model router.
- Full log: `evidence/conformance-public-2.log` in the project workspace
  (an earlier run before the specialist layer, `conformance-public-1.log`,
  also ended in Result: PASS).
- One check is INFO, not PASS, by the checker's own design: **P2 (a real
  model accepts the page's request) was skipped because no Otari API key
  was available in this environment** (`CONFORMANCE_OTARI_API_KEY` unset).
  The page check therefore used the checker's scripted model stand-in. No
  real-model execution log exists for this submission, and none is claimed:
  if a key is provided, re-running the same command with
  `CONFORMANCE_OTARI_API_KEY` set turns P2 into a real check.

## 2. Automated tests — 30/30 pass

```
node --test tests/agentified.test.mjs tests/specialist.test.mjs
ℹ tests 30 · pass 30 · fail 0
```

- `tests/agentified.test.mjs` (18 tests, the site's original suite): the
  network validates, actions match the manifest, writes refuse bad input
  without changing state, the irreversible order needs confirmation, the
  partner dialog behaves, and every model call stays inside the 16,000
  character budget (measured: 6,831 system + 9,140 tool definitions =
  15,971).
- `tests/specialist.test.mjs` (12 tests): the knowledge pool covers every
  catalog item; care guides carry evidence and keep the contested claim
  pair visible; the compatibility engine flags wrong light/CO2, credits
  the aquasoil for a root feeder's substrate need, and warns on the
  Seiryu→pH cross-effect; layout proposals respect style rules; layout
  writes validate and version the shared draft.
- Full output: `evidence/unit-tests.log` in the project workspace.

## 3. Specialist engine bench (real runs, scripted scenarios)

The engine ran over the shipped knowledge pool — 55 claims, all live,
covering all 10 catalog items, with 1 contested group (Seiryu Stone's pH
effect) kept visible rather than resolved. Five tank scenarios and three
layout proposals were executed; the full log is
`evidence/bench-specialist.log` in the project workspace. Highlights:

| Scenario | Result |
|---|---|
| Low-tech beginner tank (low light, no CO2) with Dwarf Hairgrass + Monte Carlo + Anubias | 2 problems, 4 warnings — hairgrass needs high light; both carpets want CO2; gear gaps named, each citing its claim |
| High-tech carpet tank (high light, CO2, gear present) | 0 problems, 0 warnings |
| Seiryu Stone + Monte Carlo at pH 7.4 | 1 warning — the stone's contested pH shift (0 to +0.5, widest range) can push Monte Carlo out of its 6.0–7.5 range; disagreement reported as a note |
| Amazon Sword alone, no substrate plan | 1 warning — needs "nutrient substrate or root tabs" |
| Amazon Sword + Aquasoil Substrate | 0 warnings — the aquasoil's own claim covers the requirement |
| Layout proposals | iwagumi: 10 placements (feature stone on the golden point x=0.382, support stone lower beside it); low-tech: only no-CO2, ≤medium-light plants; jungle: full background row |

Every issue the engine raises cites the claim ids and the evidence text it
rests on — no answer comes from the model's general knowledge.
