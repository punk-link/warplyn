import type { Result } from "@skladno/shared";
import type { WebBackupError } from "../errors/web-backup-error.js";


export type WebBackupResult<T> = Result<T, { code: WebBackupError["code"] }>;
