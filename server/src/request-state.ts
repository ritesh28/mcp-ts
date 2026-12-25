import { createRequestStateCodec } from "@modelcontextprotocol/server";

export type ShippingQuoteState =
	| { step: "awaiting-destination" }
	| { step: "awaiting-speed"; destination: string };

export const shippingQuoteStateCodec =
	createRequestStateCodec<ShippingQuoteState>({
		key: "demo-request-state-key-min-32b!!!!!",
		ttlSeconds: 600,
	});
