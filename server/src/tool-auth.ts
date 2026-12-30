import { type McpServer, requireScopes } from "@modelcontextprotocol/server";
import z from "zod";
import { ADDITIONAL_SCOPE, BASIC_SCOPE } from "./auth.js";

// Login scopes and what they allow:
// - other: auth gate fails (403)
// - photos: auth gate fails (403)
// - basic: auth gate passes; whoami works; list_photos fails
// - basic + photos: auth gate passes; whoami works; list_photos works
// Change oauth.scopes in inspector.json, then run npm run inspector --workspace server.
// That script deletes ~/.mcp-inspector/storage/oauth.json so Inspector registers a new Keycloak client.
export function registerToolAuth(server: McpServer) {
	server.registerTool(
		"whoami",
		{
			title: "Who Am I",
			description: "Report the caller. Requires the basic scope.",
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async (ctx) => {
			const caller = ctx.http?.authInfo;
			return {
				content: [
					{
						type: "text",
						text: `${caller?.clientId ?? "anonymous"} [${caller?.scopes.join(" ") ?? ""}]`,
					},
				],
			};
		},
	);

	server.registerTool(
		"list_photos",
		{
			title: "List Photos",
			description: "List photos. Requires the extra photos scope.",
			scopeChallenge: requireScopes(ADDITIONAL_SCOPE),
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async () => ({
			content: [
				{
					type: "text",
					text: "photos: beach.jpg, receipt.jpg",
				},
			],
		}),
	);

	server.registerTool(
		"read_album",
		{
			title: "Read Album",
			description:
				"Read a public album with basic, or a private album with basic and photos.",
			inputSchema: z.object({
				visibility: z
					.enum(["public", "private"])
					.describe("public needs basic; private also needs photos"),
			}),
			scopeChallenge: ({ request, authInfo }) => {
				const visibility = (
					request.params as { arguments?: { visibility?: unknown } }
				).arguments?.visibility;
				if (visibility !== "public" && visibility !== "private") {
					return;
				}

				const scopes =
					visibility === "private"
						? ([BASIC_SCOPE, ADDITIONAL_SCOPE] as const)
						: ([BASIC_SCOPE] as const);
				return scopes.every((scope) => authInfo?.scopes.includes(scope))
					? undefined
					: {
							scopes,
							errorDescription: `${visibility} album access is required`,
						};
			},
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
			},
		},
		async ({ visibility }) => ({
			content: [
				{
					type: "text",
					text: `Opened the ${visibility} album.`,
				},
			],
		}),
	);
}
