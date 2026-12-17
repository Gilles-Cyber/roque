// Clé courte d'une position : pièces + trait + roques (sans la case en passant ni les compteurs).
// Partagée par le script de données et l'application, pour retrouver le nom d'une ouverture.
export function posKey(fen: string): string {
  const key = fen.split(' ').slice(0, 3).join(' ')
  // cyrb53 : hachage 53 bits, collisions négligeables pour quelques milliers de positions.
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}
