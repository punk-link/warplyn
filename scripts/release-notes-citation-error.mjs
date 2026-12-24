export class ReleaseNotesCitationError extends Error {
    constructor() {
        super(
            "Release review returned invalid source or commit citations after automatic correction. " +
            "Completed reviews were saved; no invalid findings or release notes were accepted."
        );
        this.name = "ReleaseNotesCitationError";
    }
}
