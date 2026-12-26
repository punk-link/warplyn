


export interface KeyBindingEvent {
    key: string;
    code?: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    repeat: boolean;
    isComposing: boolean;
    target: EventTarget | null;
    preventDefault(): void;
}
