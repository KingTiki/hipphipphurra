# GitHub and releases

All CI runs test on Linux and Windows, validate both Compose files and smoke-test one Linux/amd64 image. Only published releases build with release labels and push the tested image to GHCR. The Git release tag is the version source.

| Trigger | Tags |
| --- | --- |
| Published stable release, e.g. `v1.0.0` | `1.0.0`, `latest`, commit tag |
| Published prerelease, e.g. `v1.1.0-rc.1` | `1.1.0-rc.1`, commit tag |
| Branch push, pull request, or manual workflow run | Build and test only; no push |
| Tag push without a release, or release draft | No publication |

To publish, use **GitHub → Releases → Draft a new release**, select or create a tag
such as `v1.0.0`, and choose **Publish release**. A tag push alone is insufficient.
CI checks the release tag's code and tests the release image before upload. Each
image also receives `sha-<full-commit-sha>`; OCI labels record the repository URL
and commit SHA.

Tags must use `vMAJOR.MINOR.PATCH`, optionally with a prerelease suffix such as
`v1.0.0-rc.1`. Build metadata using `+` is not supported. Only stable releases update
`latest`. Either the GitHub prerelease flag or a prerelease suffix prevents it.

The publish job uses the automatically provided `GITHUB_TOKEN` with `packages: write`.
No custom token is needed. Pull request checks do not log in to the registry.
Actions and the Docker base image are pinned; Dependabot checks them monthly.

New GHCR packages are initially private. After the first publication, open
**Packages → Package → Package settings → Change visibility** and select **Public**
for downloads without authentication. Private images require `docker login ghcr.io`.
[GitHub documentation](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

Configure required CI checks and enable
private vulnerability reporting. GitHub Pages cannot run this Node server with
SQLite and its scheduler.

[Back to the README](../README.md)
