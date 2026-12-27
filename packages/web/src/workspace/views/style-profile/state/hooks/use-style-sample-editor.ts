import { useState, type ChangeEvent } from "react";
import type { StyleProfileViewActions } from "../../contracts/style-profile-view-actions.js";
import type { StyleProfileOperationRunner } from "../contracts/style-profile-operation-runner.js";


export function useStyleSampleEditor(add: StyleProfileViewActions["add"], run: StyleProfileOperationRunner) {
    const [name, setName] = useState("");
    const [content, setContent] = useState("");
    const [adding, setAdding] = useState(false);
    const [validationFailed, setValidationFailed] = useState(false);
    const [uploadFailed, setUploadFailed] = useState(false);
    const submit = (origin?: "import") => {
        if (!content.trim()) {
            setValidationFailed(true);
            return;
        }

        run(
            "add",
            () => add(name, content, origin),
            () => {
                setValidationFailed(false);
                setName("");
                setContent("");
                setAdding(false);
            },
        );
    };
    const importFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file)
            return;

        const txtPattern = /\.(txt|md)$/i;
        if (!txtPattern.test(file.name)) {
            setUploadFailed(true);
            event.target.value = "";
            return;
        }

        void file.text().then(
            (text) => {
                setUploadFailed(false);
                const txtPattern = /\.(txt|md)$/i;
                setName(file.name.replace(txtPattern, ""));
                setContent(text);
            },
            () => setUploadFailed(true),
        );
        event.target.value = "";
    };

    return {
        data: { name, content, adding, validationFailed, uploadFailed },
        actions: { setName, setContent, setAdding, onSubmit: submit, onImport: importFile },
    };
}
