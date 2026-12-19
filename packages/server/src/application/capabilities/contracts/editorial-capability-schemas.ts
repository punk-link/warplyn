import { z } from "zod";
import { isPublishLimitProfileId, normalizeWritingLanguage } from "@skladno/shared";

const requiredText = z.string().min(1).refine((value) => Boolean(value.trim()));

/** Shared by model tool encoding and application execution; unknown arguments fail closed. */
export const editorialCapabilitySchemas = {
    "alternative-kind": z.strictObject({ type: z.enum(["title", "opening", "discussion"]) }),
    none: z.strictObject({}),
    "proposal-operation": z.strictObject({ operation: z.enum(["thesis_to_narrative", "flow_revision"]) }),
    "target-language": z.strictObject({ targetLanguage: requiredText }),
    title: z.strictObject({ title: requiredText }),
    language: z.strictObject({ language: requiredText.refine((value) => normalizeWritingLanguage(value) !== undefined) }),
    "publishing-profile": z.strictObject({ profileId: requiredText.refine(isPublishLimitProfileId) }),
    "style-rules": z.strictObject({ rules: z.string() }),
    "artifact-id": z.strictObject({ artifactId: requiredText }),
    "finding-ids": z.strictObject({ findingIds: requiredText.refine((value) => value.split(",").every((id) => Boolean(id.trim()))) }),
} satisfies Record<string, z.ZodType<Readonly<Record<string, string>>>>;
