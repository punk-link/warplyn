import { type Dispatch, type SetStateAction } from "react";


export type AssistantStateSetter<T> = Dispatch<SetStateAction<T>>;
