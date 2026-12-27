/** Text-only model context used by Editorial writing operations. */
export interface ModelMessage {
    role: "system" | "user" | "assistant";
    content: string;
}
