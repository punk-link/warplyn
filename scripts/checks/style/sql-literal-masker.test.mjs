import assert from "node:assert/strict";
import test from "node:test";
import SqlLiteralMasker from "../../../eslint-rules/sql-literal-masker.mjs";


test(
    "SQL literals and identifiers retain offsets while hiding clause-like text",
    () => {
        for (const [open, close] of [["'", "'"], ['"', '"'], ["`", "`"], ["[", "]"]]) {
            const literal = `${open}FROM WHERE${close}`;
            const sql = `SELECT ${literal} FROM entries`;
            assert.equal(new SqlLiteralMasker(sql).mask(), `SELECT ${" ".repeat(literal.length)} FROM entries`);
        }
    }
);


test(
    "SQL block comments retain line endings and line comments end at LF",
    () => {
        const block = "/* FROM\r\nWHERE */";
        assert.equal(new SqlLiteralMasker(block).mask(), " ".repeat(7) + "\r\n" + " ".repeat(8));
        const line = "SELECT x -- FROM y\r\nWHERE z";
        assert.equal(new SqlLiteralMasker(line).mask(), "SELECT x " + " ".repeat(10) + "\nWHERE z");
    }
);


test(
    "escaped quote masking preserves the established formatter offsets",
    () => {
        assert.equal(new SqlLiteralMasker("'a''b'").mask(), "  '   ");
        assert.equal(new SqlLiteralMasker("'unfinished").mask(), " ".repeat(11));
    }
);
