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

The spec carries no intake types. Each intake's shape is a JSON Schema download
from the API reference's Intake Schemas list, one file per protocol version:
`/schemas/<Intake>.v<N>.json`. The ones the app sends are copied into
`intakes/`, and their types are generated from them:

```sh
npm run intake:types   # writes src/lib/lithos/intakes.d.ts, one <Intake>V<N> type per file
```

`src/lib/lithos/types.ts` names the version the app sends:

| File | Type in `types.ts` | Sent by |
|---|---|---|
| `LipidManagementInitialIntake.v2.json` | `LipidPcsk9InitialIntake` | `/start`, `lipid_pcsk9` (version 2, in effect Dec 3 2026) |
| `LipidManagementInitialIntake.v1.json` | `LipidManagementInitialIntake` | the membership side, `lipid_management` |
| `LipidManagementFollowUpIntake.v1.json` | `LipidManagementFollowUpIntake` | the recheck, `lipid_management` |

`lipid_management` is deprecated and has no download of its own; version 1 of
the shared download takes its answers. When a protocol publishes a new version,
copy its `.v<N>.json` here, regenerate, point the type in `types.ts` at it, and
fix what the compiler finds. Read the questions themselves from
`GET /v1/protocols/{protocol}/intake`.

Copied on 2026-12-09, built from `lithoshealth/lithos`
`api/swagger/v1/protocol-intakes.json` the way the docs build writes the downloads.
