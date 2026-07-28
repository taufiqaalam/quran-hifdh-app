# Future feature backup

AyahNest currently focuses on the product loop that is ready for users:

1. Browse a sūrah.
2. Read the Indo-Pak Arabic, transliteration and English meaning.
3. Listen to a trusted reciter.
4. Recite one āyah, a range or a whole sūrah.
5. Receive automatic text-based feedback.

The following advanced modules are preserved in the repository but disabled in
the current release:

| Feature | Route | Code |
| --- | --- | --- |
| Guided lessons | `/lesson` | `app/lesson`, `components/lesson`, `lib/lesson` |
| Smart review | `/review` | `app/review`, `components/review`, `lib/review` |
| Teacher tests | `/test` | `app/test`, `components/test`, `lib/test` |
| Detailed progress | `/progress` | `app/progress`, `lib/store.ts` |
| Weakness insights | `/insights` | `app/insights`, `lib/analytics` |
| Similar āyāt | `/similar` | `app/similar`, `components/similar`, `lib/similar` |

## Enabling a feature later

Release flags are centralised in `lib/product-features.ts`. Before changing a
flag to `true`:

1. Test the module against the latest recitation and Qur’an data flow.
2. Confirm its interface matches the AyahNest design system.
3. Add the route deliberately to the main navigation or **My space**.
4. Update the in-app How it works guide.
5. Run tests, lint and the production build.

The preserved modules should not be advertised as available until their flag is
enabled and their release checks pass.
