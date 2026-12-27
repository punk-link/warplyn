import type { ChangeEvent } from "react";


export interface StyleProfileSourcesActions {
    setAdding: (value: boolean | ((previous: boolean) => boolean)) => void;
    setName: (value: string) => void;
    setContent: (value: string) => void;
    onImport: (event: ChangeEvent<HTMLInputElement>) => void;
    onSubmit: () => void;
    onRemove: (id: string) => void;
    onSetIncluded: (id: string, included: boolean) => void;
    onSnapshot: (revisionId: string | undefined) => void;
}

