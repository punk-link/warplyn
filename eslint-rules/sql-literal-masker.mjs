export default class SqlLiteralMasker {
    constructor(sql) {
        this.characters = sql.split("");
        this.index = 0;
        this.quote = undefined;
        this.comment = undefined;
    }


    mask() {
        for (this.index = 0; this.index < this.characters.length; this.index++) {
            if (this.comment === "line")
                this.consumeLineComment();
            else if (this.comment === "block")
                this.consumeBlockComment();
            else if (this.quote)
                this.consumeQuotedValue();
            else
                this.startLiteral();
        }

        return this.characters.join("");
    }


    consumeLineComment() {
        if (this.characters[this.index] === "\n")
            this.comment = undefined;
        else
            this.characters[this.index] = " ";
    }


    consumeBlockComment() {
        if (this.characters[this.index] === "*" && this.characters[this.index + 1] === "/") {
            this.maskPair();
            this.comment = undefined;
        } else {
            this.maskCharacter();
        }
    }


    consumeQuotedValue() {
        const character = this.characters[this.index];
        if (character === this.quote) {
            if (this.characters[this.index + 1] === this.quote) {
                this.characters[this.index + 1] = " ";
                this.index++;
            } else {
                this.quote = undefined;
            }
        }

        if (character !== "\n" && character !== "\r")
            this.characters[this.index] = " ";
    }


    startLiteral() {
        const character = this.characters[this.index];
        const next = this.characters[this.index + 1];
        if (character === "-" && next === "-") {
            this.maskPair();
            this.comment = "line";
        } else if (character === "/" && next === "*") {
            this.maskPair();
            this.comment = "block";
        } else if (["'", '"', "`", "["].includes(character)) {
            this.quote = character === "[" ? "]" : character;
            this.characters[this.index] = " ";
        }
    }


    maskPair() {
        this.characters[this.index] = " ";
        this.characters[this.index + 1] = " ";
        this.index++;
    }


    maskCharacter() {
        const character = this.characters[this.index];
        if (character !== "\n" && character !== "\r")
            this.characters[this.index] = " ";
    }
}
