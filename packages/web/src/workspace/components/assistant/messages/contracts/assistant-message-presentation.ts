export interface AssistantMessagePresentation {
    authorMessage: boolean;
    skillId?: string;
    label: string;
    messageContent: string;
    skillOffset?: number;
    selectionText?: string;
    view: "proposal" | "fact-check" | "style-profile" | "translations" | undefined;
    handoffOwnsContent: boolean;
    dateTime: string;
}
