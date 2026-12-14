# Security policy

Dimension Letters OSS is an experimental, single-user local tool. It is not supported as a public hosted service. The current 0.x development branch receives best-effort fixes; no service-level commitment is made.

If you discover a vulnerability, please avoid posting secrets, exploit payloads, or private transcripts in public issues. Use GitHub private vulnerability reporting if it is enabled, or open an issue with a minimal non-sensitive description requesting a private contact channel. Do not test against other users' systems without permission.

Keep the server on loopback. Store provider keys only in your own environment. Review model provider retention policies. Browser and worker data are plaintext and not access-controlled across local users. Templates and plugins are data-only formats, but their text can still contain confidential or misleading content. The model-confirmation header is not authentication. No security audit or certification is claimed.
