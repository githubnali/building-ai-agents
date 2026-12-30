import "dotenv/config";
import OpenAI from "openai";

import {getMenu} from "./menu.js";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

//your config
const config = {
  model: "gpt-6-luna",
  instructions: "You are a helpful assistant that writes about hyderabadi eats restro",
}

// question to ask the model
const question = process.argv[2] ?? "Whats the cost of gulab jamuna?";

// fetch menu items from menu.js
const menuTool = {
    type: "function",
    name: "get_menu",
    description: "Get current the current menu items for a restaurant",
    parameters: {
      type: "object",
      properties: {
      },
      required: [],
      additionalProperties: false,
    },
    strict: true,
  }


// create input for the model
// const input = question + "\n\nMenu Items:\n" + JSON.stringify(menuItems);

const input = [
    {
        role: "user",
        content: question,
    },
]

const first = await client.responses.create({
    ...config,
    input,
    // tools: [{type: "web_search"}],
    tools: [menuTool],
    parallel_tool_calls: false,
});


console.log("First LLM response successful...");

const call = first.output.find((o) => o.type === "function_call");

if(!call) {
  console.log("NO Tool Call Required....");
  console.log(first.output_text);
}else {
  const toolResponse = await getMenu();

  input.push(first.output[0]);
  input.push({
    type: "function_call_output",
    call_id: call.call_id,
    output: JSON.stringify(toolResponse),
  })

  //second llm call with tool output
  const finalLLMCall = await client.responses.create({
    ...config,
    input,
  })

  console.log("Final response from model:", finalLLMCall.output_text);
}
