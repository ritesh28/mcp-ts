import { serve } from "@hono/node-server";
import { createMcpHonoApp } from "@modelcontextprotocol/hono";
import {
	createMcpHandler,
	oauthMetadataResponse,
} from "@modelcontextprotocol/server";
import type { Context } from "hono";
import { authGate, authMetadataOptions, loadAuthMetadata } from "./auth.js";
import { createAcmeSupportServer } from "./server.js";
import { toolNotifyBus } from "./tool-notify.js";

// Load the Keycloak realm metadata and prepare the discovery documents this MCP server will publish.
const metadataOptions = authMetadataOptions(await loadAuthMetadata());

const handler = createMcpHandler(createAcmeSupportServer, {
	bus: toolNotifyBus,
	onerror: (error: Error) =>
		console.error("acme-support MCP server error: ", error.message),
});

const app = createMcpHonoApp();

app.all("/mcp", async (c: Context) => {
	const auth = await authGate(c.req.raw);
	if (auth instanceof Response) return auth;
	return handler.fetch(c.req.raw, {
		authInfo: auth,
		parsedBody: c.get("parsedBody"),
	});
});

app.all("*", (c) => {
	// Serve OAuth discovery documents for well-known paths; anything else is a 404.
	return oauthMetadataResponse(c.req.raw, metadataOptions) ?? c.notFound();
});

const httpServer = serve(
	{
		fetch: app.fetch,
		hostname: "127.0.0.1",
		port: 3100,
	},
	() => {
		console.error(
			"acme-support MCP server listening on http://127.0.0.1:3100/mcp",
		);
	},
);

process.on("SIGINT", async () => {
	await handler.close();
	httpServer.close();
});
