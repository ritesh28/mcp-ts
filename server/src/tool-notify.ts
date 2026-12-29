import { setTimeout as delay } from "node:timers/promises";
import {
	InMemoryServerEventBus,
	type McpServer,
} from "@modelcontextprotocol/server";

export const toolNotifyBus = new InMemoryServerEventBus();

// Keep the tool state across HTTP requests.
const state = {
	description: "Run the weekly report",
	enabled: true,
};
let started = false;

export function registerToolNotify(server: McpServer) {
	const report = server.registerTool(
		"run-report",
		{ description: state.description },
		async () => ({
			content: [{ type: "text", text: "report queued" }],
		}),
	);

	if (!state.enabled) {
		report.disable();
	}

	if (!started) {
		started = true;
		void (async () => {
			await delay(3000);
			state.description = "Run the weekly report and email it";
			report.update({ description: state.description });
			toolNotifyBus.publish({ kind: "tools_list_changed" });

			await delay(3000);
			state.enabled = false;
			report.disable();
			toolNotifyBus.publish({ kind: "tools_list_changed" });

			await delay(3000);
			state.enabled = true;
			report.enable();
			toolNotifyBus.publish({ kind: "tools_list_changed" });
		})();
	}

	return report;
}
