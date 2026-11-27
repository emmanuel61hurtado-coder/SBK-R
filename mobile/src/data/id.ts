/** UUID versión 7: ordenable por fecha. No se usa como secreto. */
export function newId(): string {
  const time = Date.now().toString(16).padStart(12, '0');
  const random = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const variant = (8 + Math.floor(Math.random() * 4)).toString(16);
  return `${time.slice(0, 8)}-${time.slice(8)}-7${random(3)}-${variant}${random(3)}-${random(12)}`;
}
