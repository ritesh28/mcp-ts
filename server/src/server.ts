import { McpServer } from "@modelcontextprotocol/server"
import { registerTools } from "./tools.js"

export const createAcmeSupportServer = () => {
    const server = new McpServer({
        name: 'acme-support',
        version: '1.0.0'
    }, {
        logger: {
            debug: (...args: unknown[]) => console.error("[debug] ", ...args),
            warn: (...args: unknown[]) => console.error('[warn ', ...args)
        }
    })

    // tools, skills, prompts, resources
    registerTools(server)

    return server
}