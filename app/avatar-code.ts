export const validAvatar = (value: unknown): value is string =>
  typeof value === 'string' && /^(?:[mf][0-7]|[0-7]-[0-3])-[0-3]$/.test(value);
