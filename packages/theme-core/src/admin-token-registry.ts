import { resolveToken, type TokenMap } from './admin-compiler.js';

/** Raw reference, resolved value and actual editor target are distinct.
 * A semantic literal edits itself; an alias edits the referenced base token. */
export function describeAdminToken(tokens: TokenMap, key: string) {
  const raw = tokens[key];
  const reference = /^var\((--td-[\w-]+)\)$/.exec(raw ?? '')?.[1];
  const value = resolveToken(tokens, key);
  let editTarget = key;
  if (value !== undefined) {
    for (let alias = reference; alias; alias = /^var\((--td-[\w-]+)\)$/.exec(tokens[alias] ?? '')?.[1]) {
      editTarget = alias;
    }
  }
  return { key, raw, reference, value, editTarget };
}
