# Product model

`areas/` contains the source records for capabilities, contracts, persistence, ownership and scenario
evidence. `schema/product-area.schema.json` defines their validated structure. These are operational
repository inputs, separate from human-maintained development guides.

Before changing behavior or ownership, run `npm run product:impact -- <affected-paths>` and
`npm run product:lookup -- <IDs>`. Update the relevant area records when implemented behavior changes.
Run `npm run product:docs` to regenerate the [readable inventories](../docs/development/product/feature-inventory.md),
then `npm run product:check` to validate records, source ownership, evidence and generated views.
Do not hand-edit generated inventories or renumber stable capability and scenario IDs for directory cleanup.

See the [documentation index](../docs/README.md) for developer guidance and the role of release records.
