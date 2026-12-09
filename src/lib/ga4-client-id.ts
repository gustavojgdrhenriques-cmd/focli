const CLIENT_ID = /^[0-9]{1,20}\.[0-9]{1,20}$/;

export function isGaClientId(value: string): boolean {
  return CLIENT_ID.test(value);
}

/** Reads the GA4 client id from a `_ga` cookie. The raw cookie is not returned. */
export function readGaClientId(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)_ga=GA1\.\d+\.(\d{1,20}\.\d{1,20})(?:\s*;|$)/);
  const clientId = match?.[1];
  return clientId && isGaClientId(clientId) ? clientId : null;
}
