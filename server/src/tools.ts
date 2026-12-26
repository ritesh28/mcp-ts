import type { McpServer } from "@modelcontextprotocol/server";
import z from "zod";
import { getProduct, productSchema } from "./data.js";

export function registerTools(server: McpServer) {
	server.registerTool(
		"get_product",
		{
			title: "Get Product",
			description: "Look up an Acme catalog product by id (1,2, or 3)",
			inputSchema: z.object({
				id: z
					.number()
					.int()
					.positive()
					.describe("product id to fetch. Required."),
			}),
			outputSchema: productSchema,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async ({ id }) => {
			const product = getProduct(id);
			if (!product) {
				return {
					content: [
						{
							type: "text",
							text: `No product found for id ${id}. Try 1, 2 or 3`,
						},
					],
					isError: true,
				};
			}
			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(product, null, 2),
					},
				],
				structuredContent: product,
			};
		},
	);
	server.registerTool(
		"sync_inventory",
		{
			title: "Sync Inventory",
			description: "Run a multi-step inventory sync and reports progress",
			inputSchema: z.object({
				steps: z
					.number()
					.int()
					.min(1)
					.max(20)
					.default(5)
					.describe("how many sync steps to run. default is 5"),
				delayMs: z
					.number()
					.int()
					.min(0)
					.max(2000)
					.default(200)
					.describe("delay between steps in ms. default is 200"),
			}),
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async ({ steps, delayMs }, ctx) => {
			const progressToken = ctx.mcpReq._meta?.progressToken;

			for (let i = 0; i <= steps; i++) {
				if (ctx.mcpReq.signal.aborted) {
					console.error("Cancelled");
					return {
						content: [
							{
								type: "text",
								text: `Inventory sync cancelled after ${i - 1}/${steps} steps`,
							},
						],
					};
				}

				await new Promise((resolve) => setTimeout(resolve, delayMs));

				if (progressToken !== undefined) {
					await ctx.mcpReq.notify({
						method: "notifications/progress",
						params: {
							progressToken,
							progress: i,
							total: steps,
							message: `sync step ${i}/${steps}`,
						},
					});
				}
			}

			return {
				content: [
					{
						type: "text",
						text: `Inventory sync completed. Finished ${steps} steps.`,
					},
				],
			};
		},
	);
}
