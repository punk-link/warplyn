import { FACT_CHECK_STATUS } from "@skladno/shared";

export const tone = {
    [FACT_CHECK_STATUS.SUPPORTED]: "success",
    [FACT_CHECK_STATUS.DISPUTED]: "error",
    [FACT_CHECK_STATUS.UNVERIFIABLE]: "warning",
} as const;
