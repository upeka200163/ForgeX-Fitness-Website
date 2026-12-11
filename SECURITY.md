# Security Policy

## Supported Versions

ForgeX Fitness is a continuously deployed web application. Only the latest
code on the `main` branch is supported with security fixes.

| Version        | Supported          |
| -------------- | ------------------ |
| `main` (latest) | :white_check_mark: |
| Older commits  | :x:                |

## Reporting a Vulnerability

Please **do not** open a public issue for security problems.

Report them privately using GitHub's built-in reporting:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability** and describe the issue, including steps to reproduce.

You can expect an initial response within **7 days**. If the report is accepted,
a fix will be prepared and released as soon as reasonably possible and you will be
credited if you wish. If it is declined, you will receive an explanation.

## Handling Secrets

- Never commit `.env` files or API keys. Use `.env.example` as a template.
- If you accidentally expose a Supabase or Gemini key, rotate it immediately.
