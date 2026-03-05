# Day 21 — Agentic AI Fundamentals
## 30-Day Web Development Learning Path

---

## What We Built

A Personal AI Assistant with 5 tools that can understand natural language requests and execute real actions:

- **Calculator** — evaluates math expressions
- **Weather** — fetches real-time weather from OpenWeatherMap API
- **Save Note** — saves notes to a local file
- **Read Notes** — reads all saved notes
- **Delete Notes** — deletes all saved notes

---

## Project Structure

```
day21-project/
  tools/
    calculator.js     ← math tool
    weather.js        ← OpenWeatherMap API tool
    notes.js          ← file system tool
  agent.js            ← agent loop + tool router
  index.js            ← entry point
  notes.txt           ← where notes get saved
  .env                ← API keys
```

---

## Core Concepts

### 1. Function Calling
The model does not execute code. It reads your tool descriptions and decides which tool to call and with what arguments. Your code does the actual work.

```
User asks something
    ↓
Model reads tool descriptions and decides which to call
    ↓
YOUR CODE executes the real function
    ↓
Model receives result and forms a natural language answer
```

**The model's job:** Understand intent, decide which tool to call, form final answer.
**Your job:** Define tools, build real functions, execute them, send results back.

---

### 2. Tool Schema Structure
Every tool must follow this exact structure — Groq rejects any deviation:

```javascript
{
    type: "function",
    function: {
        name: "toolName",           // model uses this to call the tool
        description: "Use this ONLY when...",  // model reads this to decide when to call
        parameters: {
            type: "object",         // always "object"
            properties: {           // each parameter goes here
                paramName: {
                    type: "string", // data type: string, number, boolean
                    description: "what this parameter means"
                }
            },
            required: ["paramName"] // parameters model must always provide
        }
    }
}
```

**Tool with no parameters:**
```javascript
parameters: {
    type: "object",
    properties: {},
    required: []
}
```

---

### 3. Tool Descriptions Matter
The model reads descriptions to decide when and whether to call a tool. Vague descriptions cause unexpected behavior.

```javascript
// Bad — too vague, model calls it randomly
description: "Evaluate a mathematical expression"

// Good — specific about when to use it
description: "Use this ONLY when the user explicitly asks to calculate or solve a math expression. Do not use this for any other purpose."
```

---

### 4. The Agent Loop
Instead of one request/response, the agent loops until the model gives a plain text answer.

```javascript
let response = await groq.chat.completions.create({ model, tools, messages });
let message = response.choices[0].message;

let iterations = 0;
const MAX_ITERATIONS = 10; // circuit breaker

while (message.tool_calls && message.tool_calls.length > 0) {
    iterations++;
    if (iterations > MAX_ITERATIONS) break; // hard stop

    messages.push(message); // push assistant message first

    for (const toolCall of message.tool_calls) {
        // execute tool and push result
    }

    // get next response
    response = await groq.chat.completions.create({ model, tools, messages, tool_choice: "auto" });
    message = response.choices[0].message;
}

return message.content; // final plain text answer
```

---

### 5. Message Roles
Every message in the conversation has a role that tells the model who sent it:

| Role | When to use |
|------|-------------|
| `system` | Model behavior instructions — always first message |
| `user` | The human's message |
| `assistant` | Model's response — text or tool call |
| `tool` | Your function's result sent back to model |

---

### 6. Handling Tool Calls
When the model responds with `tool_calls`, extract the function name and arguments:

```javascript
const toolName = toolCall.function.name;               // e.g. "weather"
const toolArgs = JSON.parse(toolCall.function.arguments); // always JSON.parse — it's a string
```

Send the result back with the matching `tool_call_id`:
```javascript
messages.push({
    role: "tool",
    tool_call_id: toolCall.id,  // must match original tool call
    content: String(toolResult) // always send as string
});
```

---

### 7. Tool Router
Maps the model's requested function name to your actual function:

```javascript
const toolFunctions = {
    calculator: calculator,
    weather: getWeather,
    saveNote: saveNote,
    readNotes: readNotes,
    deleteNotes: deleteNotes
}

// Usage inside loop
const toolFunction = toolFunctions[toolName];

if (!toolFunction) {
    // Safety net for unknown tools
    result = `Tool "${toolName}" is not available.`;
} else {
    result = await toolFunction(toolArgs);
}
```

---

### 8. Handling Multiple Tool Calls
The model can request multiple tools in a single response. Always loop through all of them:

```javascript
// Wrong — only handles first tool call
const toolCall = message.tool_calls[0];

// Correct — handles all tool calls
for (const toolCall of message.tool_calls) {
    // process each tool call
}
```

Note: `messages.push(message)` goes outside the for loop — push the assistant message only once.

---

### 9. API Key Authentication
Two common patterns for passing API keys:

**Query Parameter (OpenWeatherMap style):**
```javascript
const url = `https://api.example.com/data?apikey=${process.env.API_KEY}`;
```

**Request Header (most modern APIs):**
```javascript
const response = await fetch(url, {
    headers: {
        "Authorization": `Bearer ${process.env.API_KEY}`
        // or
        "X-API-Key": process.env.API_KEY
    }
});
```

Always store keys in `.env`, never hardcode them.

---

### 10. Circuit Breaker Pattern
Always add a max iterations guard — models can misbehave and loop forever:

```javascript
let iterations = 0;
const MAX_ITERATIONS = 10;

while (message.tool_calls) {
    iterations++;
    if (iterations > MAX_ITERATIONS) {
        console.log("Max iterations reached, stopping.");
        break;
    }
    // rest of loop
}
```

`tool_choice: "auto"` hints the model to stop calling tools — but it is not guaranteed. The circuit breaker is your hard stop that always works regardless of model behavior.

---

## New Syntaxes Reference

| Syntax | What it does |
|--------|-------------|
| `message.tool_calls` | Array of tool calls model wants to make — undefined if model answered directly |
| `toolCall.function.name` | Name of the tool model wants to call |
| `toolCall.function.arguments` | Model's arguments as a JSON string — always JSON.parse() it |
| `toolCall.id` | Unique ID linking tool call to its result |
| `role: "tool"` | Special message role for tool results |
| `tool_call_id` | Links your result back to the model's original tool call |
| `tool_choice: "auto"` | Hints model to stop calling tools when it has enough data |
| `role: "system"` | Sets model behavior for entire conversation |
| `fs.appendFileSync()` | Writes to file without deleting existing content |
| `fs.readFileSync()` | Reads entire file as string |
| `fs.existsSync()` | Checks if file exists before reading/writing |
| `fs.writeFileSync("f", "")` | Overwrites file with empty string to clear it |
| `export async function` | Makes an async function importable by other files |
| `break` | Exits a loop immediately |
| `continue` | Skips current iteration, moves to next |
| `response.ok` | True if HTTP status is 200-299, false otherwise |
| `await response.json()` | Parses API response body into JS object |

---

## Common Mistakes & Fixes

| Mistake | Fix |
|---------|-----|
| `[object Promise]` as tool result | Add `await` before async function call |
| `required` names don't match `properties` | They must be identical strings |
| Local function name conflicts with import | Rename one of them |
| Forgetting `.js` in import path | Always include `.js` with ES modules |
| `input` instead of `messages` | Groq expects `messages` key |
| Not pushing `message` before tool result | Assistant message must come before tool result in history |
| Missing `tool_call_id` | Copy exact `id` from `toolCall.id` |
| Only handling `tool_calls[0]` | Use `for...of` to handle all tool calls |

---

## Key Insight

The model is the **brain** — it understands language and decides what to do.
Your functions are the **hands** — they actually do things in the real world.

The model becomes as powerful as the tools you give it.