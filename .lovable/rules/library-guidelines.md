# Volta Focus Hub — Guidelines

## Components

The design system exports these components — import them from `@ws-wwmu3bkkv2jqud1rqfw9/36d21d62-0f01-488b-8718-30488ad519c9` and compose them before building anything from scratch:

`AuthLayout`, `Bar`, `CheckoutModal`, `Constants`, `Divider`, `EmailChangeEmail`, `Faq`, `InviteEmail`, `Logo`, `MagicLinkEmail`, `Mascot`, `PageHead`, `PaymentTestModeBanner`, `PricingCards`, `ReauthenticationEmail`, `RecoveryEmail`, `SignupEmail`, `SocialButtons`, `Sparkle`, `VoltaProvider`, `XpBadge`

Per-component details (import stanzas, props, variants, examples) live in `.lovable/rules/libraries/{slug}/components.md` — on disk, not auto-loaded. Read that file or the component source when the name alone isn't enough.

## Theme Files

The design system's theme is delivered through the following files. The author's original source files carry the full wiring the design system needs — variable declarations, framework-specific directives, provider objects, etc. — and are the canonical import target.

- `@ws-wwmu3bkkv2jqud1rqfw9/36d21d62-0f01-488b-8718-30488ad519c9/styles.css` (source — preferred import)
- `@ws-wwmu3bkkv2jqud1rqfw9/36d21d62-0f01-488b-8718-30488ad519c9/dist/tokens.css` (auto-generated flat list of CSS custom properties — a raw-values fallback only; does NOT carry framework-specific wiring that the source files above provide)

