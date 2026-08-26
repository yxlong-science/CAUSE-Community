# Legacy immutable candidate versions

This directory is retained for backward compatibility with earlier Community
Studio candidates named `community-<versionSha256>`. The validator continues to
verify any such directory, but the CAUSE client does not select General Skills
through this directory or an `active.json` file.

The client-facing General Skills release is the complete parent `bundle/`
selected by the root `releases.json` stable channel. Content-addressed storage
requires a separately versioned release-index contract; it must not reuse or
silently reinterpret this legacy directory.
