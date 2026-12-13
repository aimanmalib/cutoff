// Who acted, for history and activity rows (PRD §5.5 «siapa bertindak»): «you» for the viewer, else the Jira display name
// the resolver looked up, else the account id; a row without an account (no signed-in user) says so.
export interface WhoText {
  you: string;
  unknown: string;
}

export function whoLabel(account: string | null, names: Readonly<Record<string, string>>, me: string | null, t: WhoText): string {
  if (!account) return t.unknown;
  if (account === me) return t.you;
  return names[account] ?? account;
}
