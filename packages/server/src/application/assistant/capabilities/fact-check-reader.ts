import type { FactCheck } from "@skladno/shared";


export interface FactCheckReader {
    listFactChecks(articleId: string): FactCheck[];
}
