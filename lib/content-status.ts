export enum ContentStatus {
  Enabled = "enabled",
  Hidden = "hidden",
  Disabled = "disabled",
}

export function isContentVisible(status: ContentStatus): boolean {
  return status === ContentStatus.Enabled;
}

export function isContentAccessible(status: ContentStatus): boolean {
  return status !== ContentStatus.Disabled;
}

export function isContentStatus(status: unknown): status is ContentStatus {
  return Object.values(ContentStatus).includes(status as ContentStatus);
}
