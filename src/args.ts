export function parseArgs(argv: string[]): Map<string, string> {
  const result = new Map<string, string>();

  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(`Expected --name value arguments; got ${argv.join(" ")}`);
    }
    result.set(key.slice(2), value);
  }

  return result;
}

export function required(args: Map<string, string>, name: string): string {
  const value = args.get(name);
  if (value === undefined) {
    throw new Error(`Missing --${name}`);
  }
  return value;
}
