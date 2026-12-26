import {
	ProtocolError,
	ProtocolErrorCode,
	type McpServer,
} from "@modelcontextprotocol/server";

const TOOLS_PAGE_SIZE = 2;

function encodeCursor(index: number): string {
	return Buffer.from(String(index), "utf8").toString("base64url");
}

function decodeCursor(cursor: string): number {
	const decoded = Buffer.from(cursor, "base64url").toString("utf8");
	const index = Number(decoded);
	if (!Number.isInteger(index) || index < 0) {
		throw new ProtocolError(
			ProtocolErrorCode.InvalidParams,
			`Invalid tools/list cursor: ${cursor}`,
		);
	}
	return index;
}

export function paginateToolList(
	server: McpServer,
	pageSize = TOOLS_PAGE_SIZE,
): void {
	server.server.use("tools/list", async (request, ctx, next) => {
		const result = await next(request, ctx);
		const tools = Array.isArray(result.tools) ? result.tools : [];
		const cursor =
			typeof request.params?.cursor === "string"
				? request.params.cursor
				: undefined;
		const start = cursor === undefined ? 0 : decodeCursor(cursor);

		if (start > tools.length) {
			throw new ProtocolError(
				ProtocolErrorCode.InvalidParams,
				`Invalid tools/list cursor: ${cursor}`,
			);
		}

		const page = tools.slice(start, start + pageSize);
		const nextIndex = start + page.length;

		return {
			...result,
			tools: page,
			...(nextIndex < tools.length
				? { nextCursor: encodeCursor(nextIndex) }
				: {}),
		};
	});
}
