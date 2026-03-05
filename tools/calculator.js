export function calculator({ expression }) {
    const result = eval(expression);
    return `${expression} = ${result}`;
}