# Topic discovery exploration

The CSV files are byte-for-byte copies of the supplied production exports.
All display counts derive from them. Proposed category labels map original IDs
without changing topic labels, IDs, category names, or relationships.

Current uses the actual CollectionPage body from DiscoveryApp.tsx, Header and
DiscoveryImage from DiscoveryComponents.tsx, the six original demo topic records,
the source logo and photographs, source global tokens and scoped discovery CSS.
Routing handlers are intentionally local preview feedback; no application routes
or production topic-to-hotel associations are imported or changed.

The saved Curacity Design System was retrieved as a read-only style donor.
Its source colors_and_type.css, README, tokens and guidance were inspected.
The existing application's matching brand tokens are kept for reference fidelity;
no new design-system artifact or application dependency is needed for this
isolated exploration.

The alternate components use the shared source taxonomy. Cruise access is a
prototype taxonomy-review control, not an approved product domain switch.
Editorial selections are prototype choices, not rankings or evidence of coverage.
Selection previews retain exact UUID/category context; no production hotel
matching adapter is connected.
