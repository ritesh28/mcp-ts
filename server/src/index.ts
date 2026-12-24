import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createAcmeSupportServer } from "./server.js";

serveStdio(createAcmeSupportServer, {
	onerror: (error: Error) =>
		console.error("acme-support MCP server error: ", error.message),
});

console.error("acme-support MCP server listening on stdio");
