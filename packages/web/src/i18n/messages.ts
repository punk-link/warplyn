import { en } from "./locales/en/index.js";


/** Canonical application-owned messages. IDs are stable; English is the source text. */
export const messages = en;

export type MessageId = keyof typeof messages;


declare global {
     
    namespace FormatjsIntl {
        interface Message {
            ids: MessageId;
        }
    }
}
