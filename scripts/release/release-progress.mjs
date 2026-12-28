function elapsedSince(started) {
    const seconds = Math.floor((Date.now() - started) / 1000);
    if (seconds < 60)
        return `${seconds}s`;

    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}


function stepOutput(label, print, terminal, elapsed) {
    const totals = new Map();
    const count = (category, amount = 1) => totals.set(category, (totals.get(category) ?? 0) + amount);
    let visible = false;
    let stage;
    let counts = "";
    let splits = 0;
    const summary = () => {
        if (!stage)
            return "";

        return ` | ${stage} | ${counts}` + (splits ? ` | splits: ${splits}` : "");
    };
    let lastLog = Date.now();
    const clear = () => {
        if (visible) {
            terminal.cursorTo(0);
            terminal.clearLine(0);
            visible = false;
        }
    };
    const log = (message) => {
        clear();
        print(message);
        lastLog = Date.now();
    };
    const refresh = () => {
        if (terminal && stage && terminal.columns > 1) {
            clear();
            const message = `[release] ${elapsed()}${summary()}`;
            terminal.write(message.slice(0, terminal.columns - 1));
            visible = true;
        } else if (Date.now() - lastLog >= 120_000) {
            log(`[release] ${label} (${elapsed()})${summary()}`);
        }
    };
    const update = (nextStage, nextCounts) => {
        const changed = stage !== nextStage;
        stage = nextStage;
        counts = nextCounts;
        if (changed && !terminal)
            log(`[release] ${label} (${elapsed()})${summary()}`);
        else
            refresh();
    };

    const split = () => {
        splits++;
    };

    const finish = (status) => {
        for (const [category, total] of totals)
            log(`Release review: ${category}: ${total}.`);

        log(`[release] ${label}: ${status} (${elapsed()})${summary()}.`);
    };

    return { print: log, update, refresh, finish, split, count };
}


function releaseTerminal(print) {
    if (print === console.log && process.stdout.isTTY && process.env.TERM !== "dumb")
        return process.stdout;
}


export async function runReleaseStep(label, action, print = console.log, terminal = releaseTerminal(print)) {
    const started = Date.now();
    const elapsed = () => elapsedSince(started);
    const output = stepOutput(label, print, terminal, elapsed);
    print(`[release] ${label}...`);
    const timer = setInterval(output.refresh, 10_000);
    try {
        const result = await action(output);
        output.finish("done");
        return result;
    } catch (error) {
        output.finish("stopped");
        throw error;
    } finally {
        clearInterval(timer);
    }
}
