import { completable, type McpServer } from "@modelcontextprotocol/server";
import z from "zod";
import { productTitleSuggestions } from "./data.js";

export function registerPrompts(server: McpServer) {
	server.registerPrompt(
		"draft_reply",
		{
			title: "draft reply",
			description: "draft a short customer-support email reply",
			argsSchema: z.object({
				customerName: z.string().describe("customer name"),
				topic: z.string().describe("what the reply is about"),
			}),
		},
		async ({ customerName, topic }) => ({
			messages: [
				{
					role: "user",
					content: {
						type: "text",
						text: `write a short, friendly Acme Store support email to ${customerName} about: ${topic}`,
					},
				},
			],
		}),
	);

	server.registerPrompt(
		"product_update",
		{
			title: "product update",
			description: "announce a catalog change to the team",
			argsSchema: z.object({
				product: completable(z.string().describe("product title"), (value) =>
					productTitleSuggestions(value),
				),
				change: z.string().describe("what changed"),
			}),
		},
		async ({ product, change }) => ({
			messages: [
				{
					role: "user",
					content: {
						type: "text",
						text: `write a short internal note announcing this Acme catalog change for ${product}: \n\n${change}`,
					},
				},
			],
		}),
	);
}
