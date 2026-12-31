export function isValidGitHubRepoSlug(slug: string): boolean {
  const segments = slug.split('/');

  if (segments.length !== 2) {
    return false;
  }

  const [owner, repoName] = segments;
  const validOwner = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner);
  const validRepo =
    /^[A-Za-z0-9._-]{1,100}$/.test(repoName) && repoName !== '.' && repoName !== '..' && !repoName.endsWith('.git');

  return validOwner && validRepo;
}

export function parseGitHubRepoSlug(repository: unknown): string | null {
  const rawUrl =
    typeof repository === 'string'
      ? repository
      : repository && typeof repository === 'object' && 'url' in repository && typeof repository.url === 'string'
        ? repository.url
        : '';
  const match = /^(?:git\+)?https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?)\/?$/.exec(rawUrl);

  if (!match) {
    return null;
  }

  const slug = match[1].replace(/\.git$/, '');

  return isValidGitHubRepoSlug(slug) ? slug : null;
}
