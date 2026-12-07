/**
 * Host half of the header clock.
 *
 * The widget itself lives entirely in the Client half (`client.js`); the Host
 * row only exists so the bundle can register a `dsh.client` entry. There is no
 * service to provide and no configuration to read, so `apply` stays empty.
 */
export function apply() {}
