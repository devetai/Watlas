# Content pipeline

Build-time Node only. Parse untrusted bytes into allowlisted data. Never evaluate MDX,
load contributor plugins or use the content checkout as a working directory for scripts.
The private manifest pins a test-only Vietnamese snapshot. Review file diffs before changing
digests. Keep fixture bytes LF on checkout. The public release requires a separately
verified commit. Only write generated artifacts into the ignored generated directory.
