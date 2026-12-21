/** Los modelos responden con Markdown (negritas, cursivas, títulos) y la app muestra texto plano. */
export function plainText(s: string): string {
  return s.replace(/\*+/g, '').replace(/^#+\s*/gm, '');
}
