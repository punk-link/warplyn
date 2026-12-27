export type StyleProfileOperationRunner = (action: string, operation: () => Promise<unknown>, onSuccess?: () => void) => void;

