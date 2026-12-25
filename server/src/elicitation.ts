import {
	acceptedContent,
	inputRequired,
	inputResponse,
	type McpServer,
} from "@modelcontextprotocol/server";
import z from "zod";
import { calculateShipping, discontinueProduct, getProduct } from "./data.js";
import {
	type ShippingQuoteState,
	shippingQuoteStateCodec,
} from "./request-state.js";

export function registerElicitation(server: McpServer) {
	server.registerTool(
		"discontinue_product",
		{
			title: "Discontinue Product",
			description:
				"Mark a catalog SKU as discontinued. Ask for a written justification first",
			inputSchema: z.object({
				id: z
					.number()
					.int()
					.positive()
					.describe("product id to discontinue. Required"),
			}),
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
				idempotentHint: true,
			},
		},
		async ({ id }, ctx) => {
			const inputKey = "justification";
			const justificationSchema = z.object({
				justification: z
					.string()
					.min(1)
					.describe("Why this product should be discontinued"),
			});

			const approval = inputResponse(ctx.mcpReq.inputResponses, inputKey);

			if (approval.kind === "missing") {
				return inputRequired({
					inputRequests: {
						[inputKey]: inputRequired.elicit({
							message: `Provide a justification before discontinuing product ${id}`,
							requestedSchema: justificationSchema,
						}),
					},
				});
			}

			if (approval.kind === "elicit" && approval.action !== "accept") {
				return {
					content: [
						{
							type: "text",
							text: `Discontinue of product ${id} was ${approval.action}. Nothing Changed.`,
						},
					],
				};
			}

			const justified = acceptedContent(
				ctx.mcpReq.inputResponses,
				inputKey,
				justificationSchema,
			);

			// business rule
			if (!justified?.justification.trim()) {
				return {
					content: [
						{
							type: "text",
							text: `Discontinue of product ${id} requires a justification. Nothing changed.`,
						},
					],
				};
			}

			const existing = getProduct(id);
			if (!existing) {
				return {
					content: [
						{
							type: "text",
							text: `No product found for id ${id}. Nothing changed.`,
						},
					],
					isError: true,
				};
			}

			if (existing.discontinued) {
				return {
					content: [
						{
							type: "text",
							text: `Product ${id} is already discontinued`,
						},
					],
					isError: true,
				};
			}

			const product = discontinueProduct(id, justified.justification.trim());

			if (!product) {
				return {
					content: [
						{
							type: "text",
							text: `Could not discontinue product ${id}`,
						},
					],
					isError: true,
				};
			}

			return {
				content: [
					{
						type: "text",
						text: `Discontinued product ${id}. \nJustification: ${product.discontinueJustification}. \n${JSON.stringify(product, null, 2)}`,
					},
				],
			};
		},
	);

	// multi-round. destination -> speed (standard/express) -> process it

	server.registerTool(
		"quote_shipping",
		{
			title: "Quote Shipping",
			description:
				"Multi-round shipping quote: ask destination, then speed (standard/express)",
			inputSchema: z.object({
				id: z
					.number()
					.int()
					.positive()
					.optional()
					.describe("Optional product id for weight-based pricing"),
			}),
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async ({ id }, ctx) => {
			const destinationSchema = z.object({
				destination: z.string().min(1).describe("ship-to city or region"),
			});
			const speedSchema = z.object({
				speed: z.enum(["standard", "express"]).describe("Shipping speed"),
			});
			const DESTINATION_KEY = "destination";
			const SPEED_KEY = "speed";

			const state = ctx.mcpReq.requestState<ShippingQuoteState>();
			console.error("state", state?.step);

			switch (state?.step) {
				case undefined:
					return inputRequired({
						inputRequests: {
							[DESTINATION_KEY]: inputRequired.elicit({
								message: "where should we ship?",
								requestedSchema: destinationSchema,
							}),
						},
						requestState: await shippingQuoteStateCodec.mint({
							step: "awaiting-destination",
						}),
					});

				case "awaiting-destination": {
					const destinationAnswer = inputResponse(
						ctx.mcpReq.inputResponses,
						DESTINATION_KEY,
					);
					if (
						destinationAnswer.kind === "elicit" &&
						destinationAnswer.action !== "accept"
					) {
						return {
							content: [
								{
									type: "text",
									text: `Shipping quote ${destinationAnswer.action}`,
								},
							],
						};
					}

					const destination = acceptedContent(
						ctx.mcpReq.inputResponses,
						DESTINATION_KEY,
						destinationSchema,
					)?.destination.trim();

					if (!destination) {
						return {
							content: [
								{ type: "text", text: "Destination is required. No quote." },
							],
						};
					}

					return inputRequired({
						inputRequests: {
							[SPEED_KEY]: inputRequired.elicit({
								message: `Which speed to ${destination}?`,
								requestedSchema: speedSchema,
							}),
						},
						requestState: await shippingQuoteStateCodec.mint({
							step: "awaiting-speed",
							destination,
						}),
					});
				}

				case "awaiting-speed": {
					const speedAnswer = inputResponse(
						ctx.mcpReq.inputResponses,
						SPEED_KEY,
					);
					if (
						speedAnswer.kind === "elicit" &&
						speedAnswer.action !== "accept"
					) {
						return {
							content: [
								{ type: "text", text: `Shipping quote ${speedAnswer.action}` },
							],
						};
					}

					const speed = acceptedContent(
						ctx.mcpReq.inputResponses,
						SPEED_KEY,
						speedSchema,
					)?.speed;

					if (!speed) {
						return {
							content: [
								{
									type: "text",
									text: "shipping speed is required. No Quote.",
								},
							],
						};
					}

					const quote = calculateShipping({
						destination: state.destination,
						speed,
						productId: id,
					});
					return {
						content: [
							{
								type: "text",
								text: quote.summary,
							},
						],
					};
				}

				default:
					return {
						content: [
							{
								type: "text",
								text: "unknown quote_shipping state",
							},
						],
						isError: true,
					};
			}
		},
	);
}
