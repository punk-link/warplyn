export interface ConnectionFieldValue<Value = string> {
    value: Value;
    setValue: (value: Value) => void;
}
