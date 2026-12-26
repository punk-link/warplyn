import ts from "typescript";


export function isTestBody(node) {
    const call = node.parent;
    if (!ts.isCallExpression(call) || !call.arguments.includes(node))
        return false;

    const registration = call.expression.getText();
    const testRegistrationPattern = /^(?:test|it|describe)(?:\.(?:only|skip|todo))?$/u;

    return testRegistrationPattern.test(registration);
}


export function isTestFile(path) {
    const testFilenamePattern = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;
    return testFilenamePattern.test(path);
}
