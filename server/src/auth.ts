import {
	type AuthInfo,
	getOAuthProtectedResourceMetadataUrl,
	OAuthError,
	OAuthErrorCode,
	type OAuthMetadata,
	type OAuthTokenVerifier,
	requireBearerAuth,
} from "@modelcontextprotocol/server";

const AUTH_SERVER_URL = "http://127.0.0.1:8080/realms/acme";
const MCP_SERVER_URL = new URL("http://127.0.0.1:3100/mcp");
export const BASIC_SCOPE = "basic";
export const ADDITIONAL_SCOPE = "photos";
const INTROSPECT_CLIENT_ID = "acme-support-api";
const INTROSPECT_CLIENT_SECRET = "acme-support-api-secret";
const RESOURCE_METADATA_URL =
	getOAuthProtectedResourceMetadataUrl(MCP_SERVER_URL);

let introspectionEndpoint = `${AUTH_SERVER_URL}/protocol/openid-connect/token/introspect`;

// Fetch the Keycloak realm discovery document (issuer, authorize URL, token URL).
export async function loadAuthMetadata(): Promise<OAuthMetadata> {
	const response = await fetch(
		`${AUTH_SERVER_URL}/.well-known/openid-configuration`,
	);
	if (!response.ok) {
		throw new Error(
			`Keycloak is not running at ${AUTH_SERVER_URL}. Start it with: npm run auth --workspace server`,
		);
	}
	const metadata = (await response.json()) as OAuthMetadata & {
		introspection_endpoint?: string;
	};
	if (metadata.introspection_endpoint) {
		introspectionEndpoint = metadata.introspection_endpoint;
	}
	return metadata;
}

// Combine the authorization server metadata with this MCP server's URL and scopes.
export function authMetadataOptions(oauthMetadata: OAuthMetadata) {
	return {
		oauthMetadata,
		resourceServerUrl: MCP_SERVER_URL,
		scopesSupported: [BASIC_SCOPE, ADDITIONAL_SCOPE, "other"],
		resourceName: "Acme Support",
		dangerouslyAllowInsecureIssuerUrl: true,
	};
}

const verifier: OAuthTokenVerifier = {
	async verifyAccessToken(token) {
		const credentials = Buffer.from(
			`${INTROSPECT_CLIENT_ID}:${INTROSPECT_CLIENT_SECRET}`,
		).toString("base64");
		const response = await fetch(introspectionEndpoint, {
			method: "POST",
			headers: {
				authorization: `Basic ${credentials}`,
				"content-type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({ token }),
		});
		const info = (await response.json()) as {
			active?: boolean;
			client_id?: string;
			sub?: string;
			scope?: string;
			exp?: number;
		};

		if (!response.ok || !info.active || info.exp === undefined) {
			throw new OAuthError(OAuthErrorCode.InvalidToken, "Invalid access token");
		}

		return {
			token,
			clientId: info.client_id ?? info.sub ?? "unknown",
			scopes: (info.scope ?? "").split(/\s+/).filter(Boolean),
			expiresAt: info.exp,
		} satisfies AuthInfo;
	},
};

export const authGate = requireBearerAuth({
	verifier,
	requiredScopes: [BASIC_SCOPE],
	resourceMetadataUrl: RESOURCE_METADATA_URL,
});
