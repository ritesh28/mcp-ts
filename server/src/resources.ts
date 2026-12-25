import {
	type McpServer,
	ResourceNotFoundError,
	ResourceTemplate,
} from "@modelcontextprotocol/server";
import { getProduct, listActiveProducts, RETURNS_POLICY } from "./data.js";

export function registerResources(server: McpServer) {
	server.registerResource(
		"return_policy",
		"acme://policy/returns",
		{
			title: "Return Policy",
			description: "Acme Store return window and return rules",
			mimeType: "text/markdown",
		},
		async (uri) => {
			return {
				contents: [
					{
						uri: uri.href,
						mimeType: "text/markdown",
						text: RETURNS_POLICY,
					},
				],
			};
		},
	);

	// unbounded
	server.registerResource(
		"sku",
		new ResourceTemplate("sku://{id}", { list: undefined }),
		{
			title: "SKU (unbounded)",
			description: "product by id when the ticket already has a SKU",
			mimeType: "application/json",
		},
		async (uri, { id }) => {
			const product = getProduct(Number(id));
			if (!product) {
				throw new ResourceNotFoundError(uri.href, `Product not found: ${id}`);
			}
			const productStr = JSON.stringify(product, null, 2);
			return {
				contents: [
					{
						uri: uri.href,
						mimeType: "application/json",
						text: productStr,
					},
				],
			};
		},
	);

	// bounded
	server.registerResource(
		"catalog_product",
		new ResourceTemplate("catalog://{id}", {
			list: async () => ({
				resources: listActiveProducts().map((product) => ({
					uri: `catalog://${product.id}`,
					name: product.title,
					mimeType: "application/json",
				})),
			}),
		}),
		{
			title: "Catalog Product",
			description: "Active catalog product by id",
			mimeType: "application/json",
		},
		async (uri, { id }) => {
			const product = getProduct(Number(id));
			if (!product || product.discontinued) {
				throw new ResourceNotFoundError(
					uri.href,
					`Active catalog product not found: ${id}`,
				);
			}
			return {
				contents: [
					{
						uri: uri.href,
						mimeType: "application/json",
						text: JSON.stringify(product, null, 2),
					},
				],
			};
		},
	);
}
