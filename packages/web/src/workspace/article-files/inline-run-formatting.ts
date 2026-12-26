import type { IRunOptions } from "docx";

export type InlineRunFormatting = Pick<IRunOptions, "bold" | "italics" | "strike" | "font" | "style">;
