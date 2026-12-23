export interface DesignIssue {
  path: string;
  message: string;
}

export class DesignValidationError extends Error {
  public readonly issues: DesignIssue[];

  constructor(issues: DesignIssue[]) {
    const summary = issues.map(issue => `${issue.path || '(root)'}: ${issue.message}`).join('; ');
    super(`Invalid design document: ${summary}`);
    this.name = 'DesignValidationError';
    this.issues = issues;
  }
}

export function formatZodPath(path: PropertyKey[]): string {
  return path
    .map((segment, index) => {
      if (typeof segment === 'number') return `[${segment}]`;
      return index === 0 ? String(segment) : `.${String(segment)}`;
    })
    .join('')
    .replace(/\.\[/g, '[');
}
