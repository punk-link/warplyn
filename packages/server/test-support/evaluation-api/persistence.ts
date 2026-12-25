import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "#server/infrastructure/persistence/index";
import { createTestPersistence } from "../create-test-persistence.js";
import { registerEvaluationStores } from "./persistence-stores.js";

export type { EvaluationPersistence } from "./evaluation-persistence.js";


export function openEvaluationDatabase(filename: string): DatabaseSync {
    return openDatabase(filename);
}


export function createEvaluationPersistence(database: DatabaseSync) {
    return registerEvaluationStores(createTestPersistence(database));
}
