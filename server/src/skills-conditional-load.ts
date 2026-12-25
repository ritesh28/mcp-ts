import type { McpServer, ServerContext } from "@modelcontextprotocol/server";
import {
	type Skill,
	SkillsExtension,
	skillEntry,
} from "@modelcontextprotocol/server/ext/skills";

const SUPPORT_PLAYBOOK_MD = `---

name: support-playbook
description: How Acme frontline support looks up SKUs, quotes shipping, and drafts replies.
---

# Support playbook

1. Read \`acme://policy/returns\` when the customer asks about returns.
2. Browse \`catalog://\` or call \`get_product\` for price/details.
3. Use \`quote_shipping\` when they ask about delivery timing.
4. Use the \`draft_reply\` prompt for the customer email.
`;

const REFUNDS_MD = `---

name: refunds
description: How Acme billing handles refunds and discontinued SKUs.
---

# Billing refunds

1. Confirm the item against the returns policy.
2. If a SKU must leave the catalog, call \`discontinue_product\` with a justification.
3. Run \`sync_inventory\` after catalog changes.
4. Draft the customer reply explaining the refund timeline.
`;

const supportPlaybook = await skillEntry("support-playbook", {
	"SKILL.md": SUPPORT_PLAYBOOK_MD,
});
const refunds = await skillEntry("acme/billing/refunds", {
	"SKILL.md": REFUNDS_MD,
});

const CONTENT_BY_URI = {
	[supportPlaybook.uri]: SUPPORT_PLAYBOOK_MD,
	[refunds.uri]: REFUNDS_MD,
};

function skillsFor(ctx: ServerContext): Skill[] {
	const name =
		(ctx.mcpReq.envelope as { clientInfo?: { name?: string } } | undefined)
			?.clientInfo?.name ?? "";
	const billing = name.includes("billing");
	console.error(
		"envelop",
		JSON.stringify(ctx.mcpReq.envelope),
		"billing",
		billing,
	);
	return !billing ? [supportPlaybook, refunds] : [supportPlaybook];
}

const skills = new SkillsExtension({
	source: {
		list: async (_params, ctx) => ({ skills: skillsFor(ctx) }),
		get: async (uri, ctx) => skillsFor(ctx).find((skill) => skill.uri === uri),
		read: async (uri, ctx) => {
			const text = skillsFor(ctx).some((skill) => skill.uri === uri)
				? CONTENT_BY_URI[uri]
				: undefined;
			return text ? { text, mimeType: "text/markdown" } : undefined;
		},
		listResources: async (ctx) =>
			skillsFor(ctx).map((skill) => ({
				uri: skill.uri,
				name: skill.frontmatter.name,
				description: skill.frontmatter.description,
				mimeType: "text/markdown",
			})),
	},
});

export function registerSkills(server: McpServer) {
	skills.attach(server);
}
