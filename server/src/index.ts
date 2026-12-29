import { createServer } from "node:http";
import {
	localhostHostValidation,
	localhostOriginValidation,
	toNodeHandler,
} from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createAcmeSupportServer } from "./server.js";
import { toolNotifyBus } from "./tool-notify.js";

const handler = createMcpHandler(createAcmeSupportServer, {
	bus: toolNotifyBus,
	onerror: (error: Error) =>
		console.error("acme-support MCP server error: ", error.message),
});

const nodeHandler = toNodeHandler(handler);
const validateHost = localhostHostValidation();
const validateOrigin = localhostOriginValidation();

const httpServer = createServer((req, res) => {
	if (!validateHost(req, res) || !validateOrigin(req, res)) return;

	if (req.url?.split("?")[0] !== "/mcp") {
		res.writeHead(404).end();
		return;
	}

	void nodeHandler(req, res);
});

httpServer.listen(3100, "127.0.0.1", () => {
	console.error(
		"acme-support MCP server listening on http://127.0.0.1:3100/mcp",
	);
});

process.on("SIGINT", async () => {
	await handler.close();
	httpServer.close();
});
