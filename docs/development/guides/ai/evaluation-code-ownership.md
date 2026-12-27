# Assistant evaluation ownership

Separate pure scenario/runtime contract declarations from execution and fixture implementations.
Editorial evaluation uses scenario, execution, grading and result owners; Assistant observation and
reliability outcomes have explicit result owners. Preserve existing package export keys when changing
their internal paths, and keep development and built import conditions aligned.

The [Assistant evaluation feature](../../../../packages/ai-evaluation/src/assistant) separates scenario
definitions and catalogs (`scenarios`), isolated execution and fixture state (`runtime`), deliberate
failure injection (`faults`), captured calls and results (`observation`), and verdict rules (`grading`).
Private helpers stay beside their caller. Internal consumers import scenario contracts and fixture
values from their owners rather than loading the scenario catalog solely for a type or constant.
The public scenario catalog retains its named exports for existing package consumers.

The package's `execution` directory owns model-execution boundaries shared by Assistant, Editorial
and reliability suites. Keep Assistant-specific fixture execution under `assistant/runtime`.
The package-wide Assistant/Editorial integration suite lives in `tests/integration`; focused tests
remain beside their feature in `tests`. Preserve public package export keys and update their source,
development and built targets when relocating implementations. Update product evidence and source
fingerprint fixtures together, then build and check both development and default package imports.
