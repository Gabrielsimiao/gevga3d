export function parseProductColors(value: string): string[] {
  const seen = new Set<string>();
  return value.split(/[,;\n]/).map(color => color.trim()).filter(color => {
    const key = color.toLocaleLowerCase('pt-BR');
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}