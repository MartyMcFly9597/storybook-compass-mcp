# Validation Artifacts

This directory contains active validation artifacts used for real checks, not historical narrative.

Rules:

- Keep artifacts short and operational.
- Include owner and last-verified date.
- Archive or remove artifacts that are no longer used.
- Keep Last Verified dates fresh: CI fails when any artifact is older than 90 days.
- Override threshold with `VALIDATION_MAX_AGE_DAYS` when needed.

## Active Artifacts

| Artifact                         | Purpose                                                                                         | Owner       | Last Verified |
| -------------------------------- | ----------------------------------------------------------------------------------------------- | ----------- | ------------- |
| booking-flow-component-matrix.md | Validate booking-flow component recommendations against live public Storybook metadata (Carbon) | Maintainers | 2026-11-27    |
