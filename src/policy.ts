const BLOCKED = [/\brm\s+-rf\b/i, /\bsudo\b/i, /\bcurl\b[^\n]*\|[^\n]*(sh|bash|zsh)/i, /\bmkfs\b/i];
const SAFE_AUTO_APPROVE = [/^pwd$/i, /^ls(\s|$)/i, /^cat\s+[\w./-]+$/i, /^echo\s+/i];

export function evaluateCommand(command: string): { blocked: boolean; autoApprove: boolean } {
  const trimmed = command.trim();
  if (!trimmed) return { blocked: true, autoApprove: false };
  if (BLOCKED.some((pattern) => pattern.test(trimmed))) return { blocked: true, autoApprove: false };
  const autoApprove = SAFE_AUTO_APPROVE.some((pattern) => pattern.test(trimmed));
  return { blocked: false, autoApprove };
}
