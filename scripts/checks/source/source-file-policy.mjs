const sourceExtensionPattern = /\.(?:[cm]?[jt]s|[jt]sx)$/u;
const typescriptExtensionPattern = /\.(?:[cm]?ts|tsx)$/u;


export function isSourceFile(path) {
    return sourceExtensionPattern.test(path);
}


export function isTypescriptFile(path) {
    return typescriptExtensionPattern.test(path);
}


export function withoutSourceExtension(path) {
    return path.replace(sourceExtensionPattern, "");
}
