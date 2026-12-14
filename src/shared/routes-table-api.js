// The pages of the public API, part of the table of the pages (routes-table.js): its documentation, public and
// indexed, and the page where a signed-in person makes their keys and connects an AI assistant.
import { message } from "./routes-shared.js";

export const API_ROUTES = [
  {
    // made from the API's own list of addresses (GET /api/v1/openapi.json)
    pattern: /^\/developers$/,
    view: "developers",
    index: true,
    title: message("HOK API — Honor of Kings data for developers | {site}"),
    description: message(
      "Honor of Kings Global heroes, items, arcana, tier list and tournament drafts in your programs, or in Claude, ChatGPT and Cursor through MCP."
    )
  },
  {
    pattern: /^\/me\/api$/,
    view: "me-api",
    index: false,
    title: message("API | {site}"),
    description: message("Your API keys, and how to connect an AI assistant to your data.")
  }
];
