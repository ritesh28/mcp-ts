import path from "node:path";
import { fileURLToPath } from "node:url";
import type { McpServer } from "@modelcontextprotocol/server";
import { loadSkills } from "@modelcontextprotocol/server/ext/skills/node";

const skillRoot = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
	"skills",
);

const skills = await loadSkills(skillRoot);

export function registerSkills(server: McpServer) {
	skills.attach(server);
}
