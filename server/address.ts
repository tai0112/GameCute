import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os'

export interface Address { ip: string; name: string; note: string; score: number }
const VIRTUAL = /docker|^br-|veth|vethernet|wsl|hyper-?v|vmware|vmnet|virtualbox|vbox|virbr|podman|cni|loopback|bluetooth/i
const VPN = /tailscale|zerotier|^zt|^tun|^tap|^utun|^wg|wireguard|vpn|hamachi|ppp|warp|radmin/i
/** Xếp địa chỉ dễ dùng nhất lên đầu: Wi-Fi, rồi dây mạng, sau cùng mới tới VPN và mạng ảo. */
export function addresses(all: NodeJS.Dict<NetworkInterfaceInfo[]> = networkInterfaces()): Address[] {
  const list: Address[] = []
  for (const [name, infos] of Object.entries(all)) for (const i of infos ?? []) {
    if (i.family !== 'IPv4' || i.internal || i.address.startsWith('169.254.')) continue
    const cgnat = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(i.address)
    const lan = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)
    const [score, note] = VIRTUAL.test(name) ? [0, 'mạng ảo'] : VPN.test(name) || cgnat ? [1, 'VPN'] : !lan ? [2, 'mạng khác'] : /wi-?fi|wireless|wlan|^wl|airport/i.test(name) ? [5, 'Wi-Fi'] : [i.address.startsWith('192.168.') ? 4 : 3, 'dây mạng hoặc Wi-Fi']
    list.push({ ip: i.address, name, note, score })
  }
  return list.sort((a, b) => b.score - a.score)
}
