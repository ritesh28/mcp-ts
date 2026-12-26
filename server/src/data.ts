import z from "zod";

export type ShippingSpeed = "standard" | "express";

export const productSchema = z.object({
	id: z.number().int().positive(),
	title: z.string(),
	price: z.number(),
	weightKg: z.number(),
	discontinued: z.boolean(),
	discontinueJustification: z.string().optional(),
});

export type Product = z.infer<typeof productSchema>;

export const RETURNS_POLICY = `# Acme Returns Policy

- You may return unused items within **30 days** of delivery.
- Refunds go back to the original payment method within 5–7 business days.
- Final-sale and discontinued items are not eligible for return.
`;

const products: Product[] = [
	{
		id: 1,
		title: "Backpack",
		price: 109.95,
		weightKg: 1.2,
		discontinued: false,
	},
	{
		id: 2,
		title: "T-Shirt",
		price: 22.3,
		weightKg: 0.2,
		discontinued: false,
	},
	{
		id: 3,
		title: "Jacket",
		price: 55.99,
		weightKg: 0.9,
		discontinued: true,
	},
];

export function listProducts(): Product[] {
	return products.map((product) => ({ ...product }));
}

export function listActiveProducts(): Product[] {
	return products
		.filter((product) => !product.discontinued)
		.map((product) => ({ ...product }));
}

export function getProduct(id: number): Product | undefined {
	const product = products.find((item) => item.id === id);
	return product === undefined ? undefined : { ...product };
}

export function discontinueProduct(
	id: number,
	justification: string,
): Product | undefined {
	const product = products.find((item) => item.id === id);
	if (!product || product.discontinued) {
		return undefined;
	}

	product.discontinued = true;
	product.discontinueJustification = justification;
	return { ...product };
}

export function productTitleSuggestions(prefix: string): string[] {
	const needle = prefix.toLowerCase();
	return products
		.map((product) => product.title)
		.filter((title) => title.toLowerCase().startsWith(needle));
}

export function calculateShipping(input: {
	destination: string;
	speed: ShippingSpeed;
	productId?: number;
}): { etaDays: number; costUsd: number; summary: string } {
	const baseDays = input.speed === "express" ? 2 : 5;
	const baseCost = input.speed === "express" ? 18 : 8;

	const product =
		input.productId === undefined ? undefined : getProduct(input.productId);
	const weightBumpDays = product ? Math.ceil(product.weightKg) : 0;
	const weightBumpCost = product ? product.weightKg * 2 : 0;

	const etaDays = baseDays + weightBumpDays;
	const costUsd = Number((baseCost + weightBumpCost).toFixed(2));
	const productLabel = product ? ` for ${product.title}` : "";

	return {
		etaDays,
		costUsd,
		summary: `Shipping to ${input.destination}${productLabel} via ${input.speed}: ~${etaDays} day(s), $${costUsd}.`,
	};
}
