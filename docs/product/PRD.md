# Product requirements — accepted direction

Watlas is an interactive workflow atlas for developers and tech creators.
Vietnamese first; English since Phase 18, only with complete and reviewed content, never placeholders (ADR-021).
Three domains: AI, Development, Content Creation.

Core user journey: discover a workflow → understand problem, prerequisites and expected output →
follow interactive guided steps and synchronized diagram → validate outcome → save progress or discover related work.

Content as code: JSON graph/metadata and Restricted MDX authored separately from the website.
Content repository to be opened after an owner decision. Platform source is visible, all rights reserved; texts and author tools are licensed (LICENSE). Website frontend code is observable in browsers;
secrets must never enter bundles.

Information architecture: Home, Explore (domain/topic browsing + filtering), workflow overview/workspace,
Collections, My Workflows (saved/in progress/completed), Guides and About.
Primary domain exactly one, primary topic exactly one, up to two same-domain secondary topics.
Controlled intent, audience, tag and tool registries, difficulty beginner/intermediate/advanced,
estimated duration. Domain determined by outcome, not tool. Collection references IDs across domains.

Stable slugs/IDs independent of locale; /vi/workflows/<id>, /vi/explore/<domain>,
/vi/collections/<id>, /vi/my-workflows, /vi/guides/<slug>, the same below /en/. Graph and progress shared across locales.
Related workflows: editorial links first, topic then intent/tags/tools/domain.
