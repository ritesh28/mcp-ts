import { McpServer } from "@modelcontextprotocol/server";
import z from "zod";
import { getProduct } from "./data.js";

export function registerTools(server: McpServer) {
    server.registerTool("get_product", {
        title: "Get Product",
        description: "Look up an Acme catalog product by id (1,2, or 3)",
        inputSchema: z.object({
            id: z.number().int().positive().describe("product id to fetch. Required.")
        }),
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
        }
    },
async ({id}) => {
    const product = getProduct(id);
    if (!product) {
        return {
            content: [
                {
                    type: 'text',
                    text: `No product found for id ${id}. Try 1, 2 or 3`
                }
            ],
            isError: true
        }
    }
    return {
        content: [
            {
                type: 'text',
                text: JSON.stringify(product, null, 2)
            }
        ]
    }
})
}