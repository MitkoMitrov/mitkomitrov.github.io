# Paraskeva — approved public positioning and launch strategy

## Goals
1. Convert visitors from freelance proposals into custom trading automation engagements.
2. Attract potential customers through technical SEO and LinkedIn; offer personalized demos and custom implementations.
3. Strengthen engineering credibility in CVs and interviews.

## Brand contract
- Paraskeva is a provider-independent trading automation platform with a working implementation, not a promise of universal integrations. Existing proof of concept uses MT5 as the execution provider.
- Promote custom implementations. Primary CTA is **Request a personalized demo** (email, with prefilled discovery questions). No fake checkout, licensing terms, price, investment advice or profitability promises.
- Describe architecture using message providers, interpretation, business rules, execution providers, durable state, lifecycle management, validation and observability. Concrete integration/rule examples are clearly labelled; don't disclose proprietary strategy thresholds or credentials.
- Use sanitized screenshots or explicitly illustrative simulations only. No real funds, account numbers, messages, client data, or invented metrics.
- Credit Mitko's engineering contribution while acknowledging collaboration. Confirm permission before public disclosure of proprietary material.

## Website and content
- Featured project on home and projects index; dedicated `/paraskeva/` overview and local navigation; `/paraskeva/articles/` only explicitly associated published posts.
- Existing Astro static site and Sanity authoring pipeline, no new backend. Related project field optional, exact value `paraskeva`; all articles remain at `/articles/`, with one canonical detail URL.
- Existing CMS documents unaffected. Studio schema requires its normal redeployment before new classification is available in the managed editor.
- Dedicated light fintech brand, responsive, static first. Example workflows are illustrated, not recordings of production operation. Real demo assets are a separate follow-up.
- SEO: descriptive titles, canonical, service structured data, sitemap, real articles that answer customer and engineering questions. No fabricated content, duplicate pages or keyword stuffing.
- Upwork: use a contact-free portfolio attachment/work sample where required and keep pre-contract communication on Upwork; do not use the direct demo CTA to circumvent the platform.
- CV: "Developed a trading automation platform with provider-boundary integration, custom lifecycle rules, durable recovery and supported historical replay." Discuss defensive engineering and actual validation, not unverified production claims.

## Distribution
First content sequence: why generic copiers fail complex requirements; recovering an uncertain execution; replaying historical events through shared execution logic; isolating account/strategy lifecycles; how to specify custom rules. Publish via normal editorial review with the project association. Link back to the Paraskeva overview from each project-associated article and to the canonical article from LinkedIn. Keep unrelated articles out of the project corner.

## Media
Use the accompanying Gemini storyboard in `PARASKEVA-VIDEO-STORYBOARD.md`. Videos should be illustrative and never presented as production UI or actual performance. Add real, approved screen recordings only after review.
