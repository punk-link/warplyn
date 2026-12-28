import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";


function readWorkflow(name) {
    return parse(readFileSync(new URL(`../../.github/workflows/${name}.yml`, import.meta.url), "utf8"));
}


function runText(job) {
    return job.steps.map((step) => step.run ?? "").join("\n");
}


test(
    "desktop PR verification retains both job identities without publication authority",
    () => {
        const workflow = readWorkflow("desktop-verification");
        assert.deepEqual(Object.keys(workflow.on), ["pull_request"]);
        assert.deepEqual(workflow.permissions, { contents: "read" });
        assert.deepEqual(Object.keys(workflow.jobs), ["verify-windows", "verify-linux"]);
        assert.equal(workflow.concurrency["cancel-in-progress"], "${{ github.event_name == 'pull_request' }}");
        for (const job of Object.values(workflow.jobs)) {
            assert.equal(job.if, "github.event_name == 'pull_request'");
            assert.equal(job["timeout-minutes"], 20);
            assert.equal(job.environment, undefined);
            assert.equal(job.permissions, undefined);
            const secretsReleaseFinalizePattern = /secrets\.|gh release|finalize-release|--no-sandbox/;
            assert.doesNotMatch(JSON.stringify(job), secretsReleaseFinalizePattern);
            const artifact = job.steps.find((step) => step.uses === "actions/upload-artifact@v4");
            assert.equal(artifact.with["retention-days"], 7);
            const resultsDesktopPattern = /test-results\/desktop/;
            assert.match(artifact.with.path, resultsDesktopPattern);
        }
    }
);


test(
    "Windows verifies Electron units before packaging and desktop journeys",
    () => {
        const job = readWorkflow("desktop-verification").jobs["verify-windows"];
        assert.equal(job["runs-on"], "windows-latest");
        assert.deepEqual(
            job.steps.filter((step) => step.run).map((step) => step.run),
            ["npm ci", "npm test --workspace @skladno/electron", "npm run package:electron", "npm run verify:desktop"]
        );
        assert.equal(job.steps.at(-1).if, "failure()");
    }
);


test(
    "Linux retains installed Debian and AppImage journeys, integration validation and evidence",
    () => {
        const job = readWorkflow("desktop-verification").jobs["verify-linux"];
        assert.equal(job["runs-on"], "ubuntu-22.04");
        const runs = runText(job);
        const requireNapiKeyringPattern = /require\('@napi-rs\/keyring'\)/;
        assert.match(runs, requireNapiKeyringPattern);
        assert(runs.indexOf("npm test --workspace") < runs.indexOf("npm run make:electron:linux"));
        assert(runs.indexOf("npm run make:electron:linux") < runs.indexOf("sudo apt-get install"));
        for (const command of [
            "desktop-file-validate",
            "root:root",
            "-perm /022",
            "ldd /usr/lib/warplyn/Warplyn",
            "sha256sum",
            "dpkg-query -s warplyn",
            "node scripts/desktop/validate-appimage.mjs",
            "dpkg-deb --info"
        ])
            assert(runs.includes(command), command);

        const installed = job.steps.find((step) => step.name === "Verify desktop journeys");
        assert.equal(installed.env.WARPLYN_ELECTRON_EXECUTABLE, "/usr/lib/warplyn/Warplyn");
        assert.equal(installed.run, "xvfb-run --auto-servernum npm run verify:desktop");
        const appimage = job.steps.find((step) => step.name === "Verify AppImage desktop journeys");
        const warplynElectronExecutablePattern = /WARPLYN_ELECTRON_EXECUTABLE="\$image" xvfb-run --auto-servernum npm run verify:desktop/;
        assert.match(appimage.run, warplynElectronExecutablePattern);
        const evidence = job.steps.find((step) => step.name === "Record package evidence");
        assert.equal(evidence.if, "always()");
        assert.equal(job.steps.find((step) => step.uses === "actions/upload-artifact@v4").if, "always()");
    }
);


test(
    "release workflows retain coordinated publication and Production guards without PR triggers",
    () => {
        const windows = readWorkflow("electron-windows");
        const linux = readWorkflow("electron-linux");
        assert.deepEqual(Object.keys(windows.on), ["workflow_dispatch", "push"]);
        assert.deepEqual(windows.on.push.tags, ["v*"]);
        assert.deepEqual(Object.keys(linux.on), ["workflow_call"]);
        assert.equal(windows.jobs["verify-windows"], undefined);
        assert.equal(windows.jobs["release-windows"].needs, "release-ci");
        for (const job of [windows.jobs["release-ci"], windows.jobs.publish]) {
            assert.equal(job.permissions.actions, "read");
            assert(runText(job).includes("node scripts/release/release-ci.mjs"));
        }

        assert.equal(linux.jobs["verify-linux"], undefined);
        assert.deepEqual(windows.jobs.publish.needs, ["release-windows", "release-linux"]);
        assert.equal(windows.jobs["release-linux"].needs, "release-windows");
        assert.equal(windows.jobs["release-linux"].uses, "./.github/workflows/electron-linux.yml");
        const nodeScriptsReleasePattern = /node scripts\/release\/finalize-release.mjs/;
        assert.match(runText(windows.jobs.publish), nodeScriptsReleasePattern);
        for (const job of [windows.jobs["release-windows"], linux.jobs["release-linux"]]) {
            assert.equal(job.environment, "Production");
            assert.equal(job.permissions.contents, "write");
            assert.equal(
                job.if,
                "github.event_name == 'push' || (github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main')"
            );
            const gitMergeBasePattern = /git merge-base --is-ancestor/;
            assert.match(runText(job), gitMergeBasePattern);
        }
    }
);
