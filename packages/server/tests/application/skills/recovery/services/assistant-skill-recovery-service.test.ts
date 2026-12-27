import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { AssistantSkillRecoveryService } from "../../../../../src/application/skills/recovery/services/assistant-skill-recovery-service.js";
import { AuthorSkillService } from "../../../../../src/application/skills/authoring/services/author-skill-service.js";
import { FileAssistantSkillSource } from "../../../../../src/infrastructure/skills/packages/file-assistant-skill-source.js";
import { SkillRevisionStore } from "../../../../../src/infrastructure/skills/recovery/skill-revision-store.js";
import { SkillChangeJournal } from "../../../../../src/infrastructure/skills/recovery/skill-change-journal.js";


function interruptedCreation(context: TestContext) {
    const root = mkdtempSync(join(tmpdir(), "warplyn-recovery-port-"));
    context.after(() => rmSync(root, { recursive: true, force: true }));
    const source = new FileAssistantSkillSource("author", join(root, "skills"));
    const revisions = new SkillRevisionStore(root);
    const journal = new SkillChangeJournal(root);
    const skills = new AuthorSkillService(source, revisions, journal);
    skills.commitChange(
        {
            kind: "create",
            skillId: "synthetic-review",
            skillMarkdown: "---\nid: synthetic-review\nname: Synthetic review\ndescription: Review synthetic text.\nversion: 1\n---\nPreserve voice.",
        },
        "synthetic-request"
    );

    return { source, revisions, journal, skills };
}


test(
    "completed request lookup retains the installed package and immutable history",
    (context) => {
        const { source, revisions, journal, skills } = interruptedCreation(context);
        const before = revisions.list("synthetic-review");
        const recovery = new AssistantSkillRecoveryService(
            skills,
            (requestId) => {
                assert.equal(requestId, "synthetic-request");
                return true;
            }
        );
        assert.deepEqual(recovery.recover(), { kind: "ready" });
        assert.ok(source.get("synthetic-review"));
        assert.deepEqual(revisions.list("synthetic-review"), before);
        assert.deepEqual(journal.list(), []);
    }
);

test(
    "missing or incomplete request lookup rolls back interrupted creation",
    (context) => {
        const { source, revisions, journal, skills } = interruptedCreation(context);
        const recovery = new AssistantSkillRecoveryService(skills, () => false);
        assert.deepEqual(recovery.recover(), { kind: "ready" });
        assert.equal(source.get("synthetic-review"), undefined);
        assert.deepEqual(revisions.list("synthetic-review"), []);
        assert.deepEqual(journal.list(), []);
    }
);

test(
    "lookup failure quarantines without losing files, history or the journal and permits retry",
    (context) => {
        const { source, revisions, journal, skills } = interruptedCreation(context);
        const before = revisions.list("synthetic-review");
        let unavailable = true;
        const recovery = new AssistantSkillRecoveryService(
            skills,
            () => {
                if (unavailable)
                    throw new Error("Synthetic lookup failure");

                return true;
            }
        );
        assert.deepEqual(
            recovery.recover(),
            {
                kind: "blocked",
                skillIds: ["synthetic-review"],
                allAuthorSkills: false,
            }
        );
        assert.equal(skills.summaries().length, 0);
        assert.ok(source.get("synthetic-review"));
        assert.deepEqual(revisions.list("synthetic-review"), before);
        assert.equal(journal.list().length, 1);
        unavailable = false;
        assert.deepEqual(recovery.retry(), { kind: "ready" });
        assert.equal(skills.summaries().length, 1);
        assert.deepEqual(revisions.list("synthetic-review"), before);
    }
);

test(
    "absence of Author Skills never queries request status",
    () => {
        const recovery = new AssistantSkillRecoveryService(
            undefined,
            () => {
                throw new Error("Unexpected lookup");
            }
        );
        assert.deepEqual(recovery.recover(), { kind: "ready" });
        assert.deepEqual(recovery.retry(), { kind: "ready" });
    }
);
