# The Lithos API spec

`lithos-v1.yaml` is the Lithos partner API's OpenAPI document — the same one the
API reference is rendered from. The app's API types are generated from it:

```sh
npm run api:types   # writes src/lib/lithos/openapi.d.ts
```

`src/lib/lithos/types.ts` gives those types the names the app uses. Nothing in it
is written by hand, so when the spec changes, regenerate and the compiler shows
every place the change reaches. CI fails if the generated file and this spec
disagree.

Copied from `lithoshealth/lithos` at `d3bc730d` (2026-12-08),
`api/swagger/v1/swagger.yaml`. To update it, copy that file over this one, run
`npm run api:types`, and fix what the compiler finds.

## Intake types

The spec carries no intake types. Each intake's shape is a JSON Schema, one per
protocol version. The ones the app sends are saved in `intakes/` as
`<Intake>.v<N>.json`, where `<N>` is the protocol version, and their types are
generated from them:

```sh
npm run intake:types   # writes src/lib/lithos/intakes.d.ts, one <Intake>V<N> type per file
```

`src/lib/lithos/types.ts` names the version the app sends:

| File | Type in `types.ts` | Sent by |
|---|---|---|
| `LipidManagementInitialIntake.v2.json` | `LipidPcsk9InitialIntake` | `/start`, `lipid_pcsk9` (version 2, in effect Dec 3 2026) |
| `LipidManagementInitialIntake.v1.json` | `LipidManagementInitialIntake` | the membership side, `lipid_management` |
| `LipidManagementFollowUpIntake.v1.json` | `LipidManagementFollowUpIntake` | the recheck, `lipid_management` |

The three files are `lipid_pcsk9` schemas. `lipid_management` is deprecated and
has no schema of its own; version 1 of `lipid_pcsk9` takes its answers.

### Add a version

When a protocol publishes a new version:

1. Get its JSON Schema, in either of two ways:
   - In the partner app, open the protocol under Protocols
     ([production](https://app.lithoshealth.com/protocols),
     [sandbox](https://app-sandbox.lithoshealth.com/protocols)), pick the version
     and the intake, and click **Download JSON Schema**.
   - Call `GET /v1/protocols/lipid_pcsk9/intake?encounter_type=initial&version=2`
     and save the value of `json_schema`. Without `version` you get the current
     one.
2. Save it here as `<Intake>.v<N>.json`. The partner app names the file after the
   protocol (`LipidPcsk9InitialIntake.json`), so rename it to match the table.
3. Run `npm run intake:types`, point the type in `types.ts` at the new version,
   and fix what the compiler finds.

`GET /v1/protocols/{protocol}/intake` also returns the questions themselves.
