import net from 'node:net';

// Addresses a submitted target must never resolve to.
const blockList = new net.BlockList();

const IPV4_BLOCKED = [
  ['0.0.0.0', 8], // "this" network
  ['10.0.0.0', 8], // RFC1918
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local, cloud metadata (169.254.169.254)
  ['172.16.0.0', 12], // RFC1918
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.168.0.0', 16], // RFC1918
  ['198.18.0.0', 15], // benchmarking
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved + broadcast
];

const IPV6_BLOCKED = [
  ['::', 128], // unspecified
  ['::1', 128], // loopback
  ['64:ff9b::', 96], // NAT64 (can embed private IPv4)
  ['fc00::', 7], // unique local
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
];

for (const [addr, prefix] of IPV4_BLOCKED) blockList.addSubnet(addr, prefix, 'ipv4');
for (const [addr, prefix] of IPV6_BLOCKED) blockList.addSubnet(addr, prefix, 'ipv6');

/** Turns ::ffff:127.0.0.1 (and ::ffff:7f00:1) into plain IPv4 so v4 rules apply. */
export function normalizeIp(ip) {
  const lower = String(ip).toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const dotted = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) return dotted[1];
  const hex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const hi = Number.parseInt(hex[1], 16);
    const lo = Number.parseInt(hex[2], 16);
    return [hi >> 8, hi & 255, lo >> 8, lo & 255].join('.');
  }
  return lower;
}

/** True when the address is private, loopback, link-local or otherwise not public. */
export function isBlockedIp(ip) {
  const normalized = normalizeIp(ip);
  const family = net.isIP(normalized);
  if (family === 0) return true; // not an IP at all: fail closed
  return blockList.check(normalized, family === 4 ? 'ipv4' : 'ipv6');
}
