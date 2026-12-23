type EvaluationCheckDimension = "routing" | "context" | "completion" | "response" | "writing";


export interface EvaluationCheck {
    dimension: EvaluationCheckDimension;
    name: string;
    pass: boolean;
}
