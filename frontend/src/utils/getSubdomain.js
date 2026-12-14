export function getSubdomain(host = window.location.host) {
  const hostname = host.split(":")[0].toLowerCase();

  // Handles company-a.localhost or company-a.tenantos.com
  const parts = hostname.split(".");

  if (hostname.endsWith("localhost")) {
    return parts.length > 1 && parts[0] !== "www" ? parts[0] : null;
  }

  return parts.length > 2 && parts[0] !== "www" ? parts[0] : null;
}
