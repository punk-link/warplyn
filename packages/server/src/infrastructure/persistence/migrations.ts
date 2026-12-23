import { initialMigrations } from "./initial-migrations.js";
import { assistantWorkflowMigrations } from "./assistant-workflow-migrations.js";
import { laterMigrations } from "./later-migrations.js";


export const migrations = [...initialMigrations, ...assistantWorkflowMigrations, ...laterMigrations];
