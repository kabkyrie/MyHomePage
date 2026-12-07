(() => {
    "use strict";

    const FUNCTIONS = new Set([
        "sin", "cos", "tan", "exp", "log", "sqrt"
    ]);

    function finite(z) {
        return z &&
            Number.isFinite(z.real) &&
            Number.isFinite(z.imag);
    }

    function add(a, b) {
        return { real: a.real + b.real, imag: a.imag + b.imag };
    }

    function sub(a, b) {
        return { real: a.real - b.real, imag: a.imag - b.imag };
    }

    function mul(a, b) {
        return {
            real: a.real * b.real - a.imag * b.imag,
            imag: a.real * b.imag + a.imag * b.real
        };
    }

    function div(a, b) {
        const d = b.real * b.real + b.imag * b.imag;

        if (d === 0 || !Number.isFinite(d)) return null;

        return {
            real: (a.real * b.real + a.imag * b.imag) / d,
            imag: (a.imag * b.real - a.real * b.imag) / d
        };
    }

    function exp(z) {
        const r = Math.exp(z.real);

        return {
            real: r * Math.cos(z.imag),
            imag: r * Math.sin(z.imag)
        };
    }

    function log(z) {
        const modulus = Math.hypot(z.real, z.imag);

        if (modulus === 0) return null;

        return {
            real: Math.log(modulus),
            imag: Math.atan2(z.imag, z.real)
        };
    }

    function power(a, b) {
        if (b.imag === 0 && Number.isInteger(b.real)) {
            const n = b.real;

            if (Math.abs(n) > 128) return null;

            if (n < 0) {
                const positive = power(a, { real: -n, imag: 0 });
                return positive ? div({ real: 1, imag: 0 }, positive) : null;
            }

            let result = { real: 1, imag: 0 };
            let base = a;
            let exponent = n;

            while (exponent > 0) {
                if (exponent % 2 === 1) result = mul(result, base);

                base = mul(base, base);
                exponent = Math.floor(exponent / 2);
            }

            return finite(result) ? result : null;
        }

        if (a.real === 0 && a.imag === 0) {
            if (b.real > 0 && b.imag === 0) {
                return { real: 0, imag: 0 };
            }

            return null;
        }

        const logarithm = log(a);
        if (!logarithm) return null;

        return exp(mul(b, logarithm));
    }

    function sin(z) {
        return {
            real: Math.sin(z.real) * Math.cosh(z.imag),
            imag: Math.cos(z.real) * Math.sinh(z.imag)
        };
    }

    function cos(z) {
        return {
            real: Math.cos(z.real) * Math.cosh(z.imag),
            imag: -Math.sin(z.real) * Math.sinh(z.imag)
        };
    }

    function callFunction(name, z) {
        switch (name) {
            case "sin":
                return sin(z);

            case "cos":
                return cos(z);

            case "tan":
                return div(sin(z), cos(z));

            case "exp":
                return exp(z);

            case "log":
                return log(z);

            case "sqrt":
                return power(z, { real: 0.5, imag: 0 });

            default:
                return null;
        }
    }

    function tokenize(source) {
        const tokens = [];
        const pattern =
            /\s*((?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*|\*\*|[+\-*/^(),])/y;

        let position = 0;

        while (position < source.length) {
            pattern.lastIndex = position;

            const match = pattern.exec(source);

            if (!match) {
                if (/^\s*$/.test(source.slice(position))) break;

                throw new Error(
                    `Недопустимый символ: ${source[position]}`
                );
            }

            tokens.push(match[1]);
            position = pattern.lastIndex;
        }

        return tokens;
    }

    function compile(source) {
        if (typeof source !== "string" || !source.trim()) {
            throw new Error("Введите формулу.");
        }

        if (source.length > 200) {
            throw new Error("Формула слишком длинная (максимум 200 символов).");
        }

        const tokens = tokenize(source);
        let position = 0;

        const peek = () => tokens[position];

        function consume(expected) {
            if (peek() !== expected) {
                throw new Error(`Ожидался символ "${expected}".`);
            }

            position++;
        }

        function parseExpression() {
            let node = parseTerm();

            while (peek() === "+" || peek() === "-") {
                const operator = peek();
                position++;

                node = {
                    type: "binary",
                    operator,
                    left: node,
                    right: parseTerm()
                };
            }

            return node;
        }

        function parseTerm() {
            let node = parseUnary();

            while (peek() === "*" || peek() === "/") {
                const operator = peek();
                position++;

                node = {
                    type: "binary",
                    operator,
                    left: node,
                    right: parseUnary()
                };
            }

            return node;
        }

        function parseUnary() {
            if (peek() === "+" || peek() === "-") {
                const operator = peek();
                position++;

                return {
                    type: "unary",
                    operator,
                    value: parseUnary()
                };
            }

            return parsePower();
        }

        function parsePower() {
            let node = parsePrimary();

            if (peek() === "^" || peek() === "**") {
                position++;

                node = {
                    type: "binary",
                    operator: "^",
                    left: node,
                    right: parseUnary()
                };
            }

            return node;
        }

        function parsePrimary() {
            const token = peek();

            if (token === undefined) {
                throw new Error("Неожиданный конец формулы.");
            }

            if (token === "(") {
                position++;

                const node = parseExpression();

                consume(")");
                return node;
            }

            if (/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token)) {
                position++;

                return {
                    type: "number",
                    value: Number(token)
                };
            }

            if (/^[A-Za-z_][A-Za-z_0-9]*$/.test(token)) {
                position++;

                const name = token.toLowerCase();

                if (peek() === "(") {
                    if (!FUNCTIONS.has(name)) {
                        throw new Error(`Неизвестная функция: ${name}`);
                    }

                    position++;

                    const argument = parseExpression();

                    consume(")");

                    return {
                        type: "call",
                        name,
                        argument
                    };
                }

                if (["z", "i", "pi", "e"].includes(name)) {
                    return { type: "variable", name };
                }

                throw new Error(`Неизвестная переменная: ${name}`);
            }

            throw new Error(`Неожиданный символ: ${token}`);
        }

        const ast = parseExpression();

        if (position !== tokens.length) {
            throw new Error(`Лишний символ: ${peek()}`);
        }

        function evaluate(node, z) {
            let a;
            let b;
            let result;

            switch (node.type) {
                case "number":
                    return { real: node.value, imag: 0 };

                case "variable":
                    switch (node.name) {
                        case "z": return z;
                        case "i": return { real: 0, imag: 1 };
                        case "pi": return { real: Math.PI, imag: 0 };
                        case "e": return { real: Math.E, imag: 0 };
                    }
                    return null;

                case "unary":
                    a = evaluate(node.value, z);
                    if (!a) return null;

                    return node.operator === "-"
                        ? { real: -a.real, imag: -a.imag }
                        : a;

                case "binary":
                    a = evaluate(node.left, z);
                    b = evaluate(node.right, z);

                    if (!a || !b) return null;

                    switch (node.operator) {
                        case "+": result = add(a, b); break;
                        case "-": result = sub(a, b); break;
                        case "*": result = mul(a, b); break;
                        case "/": result = div(a, b); break;
                        case "^": result = power(a, b); break;
                    }

                    return finite(result) ? result : null;

                case "call":
                    a = evaluate(node.argument, z);
                    if (!a) return null;

                    result = callFunction(node.name, a);

                    return finite(result) ? result : null;
            }

            return null;
        }

        return (z) => {
            try {
                const result = evaluate(ast, z);
                return finite(result) ? result : null;
            } catch {
                return null;
            }
        };
    }

    window.ComplexExpression = Object.freeze({ compile });
})();
