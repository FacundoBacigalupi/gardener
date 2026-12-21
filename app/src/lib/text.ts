/** Models reply in Markdown (bold, italics, headings) and the app shows plain text. */
export function plainText(s: string): string {
  return s.replace(/\*+/g, '').replace(/^#+\s*/gm, '');
}
