import { McpServer } from "@modelcontextprotocol/server";
import { registerElicitation } from "./elicitation.js";
import { paginateToolList } from "./pagination.js";
import { registerPrompts } from "./prompts.js";
import { shippingQuoteStateCodec } from "./request-state.js";
import { registerResources } from "./resources.js";
import { registerSkills } from "./skills-conditional-load.js";
import { registerToolAuth } from "./tool-auth.js";
import { registerToolNotify } from "./tool-notify.js";
import { registerTools } from "./tools.js";

export const createAcmeSupportServer = () => {
	const server = new McpServer(
		{
			name: "acme-support",
			version: "1.0.0",
		},
		{
			capabilities: { resources: { subscribe: true } },
			logger: {
				debug: (...args: unknown[]) => console.error("[debug] ", ...args),
				warn: (...args: unknown[]) => console.error("[warn ", ...args),
			},
			requestState: { verify: shippingQuoteStateCodec.verify },
		},
	);

	// tools, skills, prompts, resources
	registerTools(server);
	registerToolAuth(server);
	registerToolNotify(server);
	registerResources(server);
	registerElicitation(server);
	registerPrompts(server);
	// registerSkills(server); // load all skills
	registerSkills(server); // conditional skills
	paginateToolList(server);

	return server;
};
