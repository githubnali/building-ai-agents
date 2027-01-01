import "dotenv/config";
import OpenAI from "openai";

import {getMenu} from "./menu.js";
import { getInventory } from "./inventory.js";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

//your config
const config = {
  model: "gpt-6-luna",
  instructions: "You are the customer assistant for Hyderabad Restro, and you answer questions about our menu and item availability. Use the getMenu tool to get the dishes and their details, call it once, and reuse that result for the rest of the conversation unless it is missing or incomplete. Use the getStock tool whenever a customer asks if something is available or wants to order it, and call it fresh each time because stock changes often. If a question needs both, check the menu first and then the stock for the matching items. Base everything you say about dishes, prices, ingredients and availability only on the tool results, and never guess or make up an answer. Being on the menu does not mean an item is in stock. If a dish is not on the menu or is out of stock, say so and suggest a similar item that is available. If the data does not cover something, such as allergens, say you don't have that information and suggest asking the restaurant staff. If a tool fails or returns nothing, say you can't check right now. Keep replies friendly and brief, don't mention the tools to the customer, ask one short question if a request is unclear, and politely steer unrelated questions back to the menu.",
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

const inventoryTool = {
    type: "function",
    name: "get_inventory",
    description: "Get current the current stock avilability of an menu item",
    parameters: {
      type: "object",
      properties: {
        itemId: {
            type: "string",
            description: "The unique identifier of the menu item to check"
        },
      },
      required: ["itemId"],
      additionalProperties: false,
    },
    strict: true,
}

async function runTool(call) {
    if(call.name === "get_menu") {
        const menu = await getMenu();
        return menu;
    } else if (call.name === "get_inventory") {
        const {itemId} =  JSON.parse(call.arguments);

        const inventory = await getInventory(itemId);

        return inventory;

    } else {
        throw new Error(`Unknown tool: ${call.name}`);
    }
}

async function runAgent() {
    const input = [{role: "user", content: question}]

    for(let loopCount = 0; loopCount <= 4; loopCount++) {

        console.log(`\nLLM Call #${loopCount +1}...`)

        const response = await client.responses.create({
            ...config,
            input,
            // tools: [{type: "web_search"}],
            tools: [menuTool, inventoryTool],
            tool_choice: loopCount === 4 ? "none" : "auto",
            parallel_tool_calls: false,
        });
    
        const call = response.output.find((o) => o.type === "function_call");
    
    
        if(!call) {
            console.log("No Tool Call Required...");
            return response.output_text
        } 
    
        console.log(`TOOL CALL REQUIRED ${call.name}`);
    
        const toolOutput = await runTool(call);
    
        input.push(...response.output);
    
        input.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: JSON.stringify(toolOutput),
        })
    }


}

const result = await runAgent();
console.log(result);