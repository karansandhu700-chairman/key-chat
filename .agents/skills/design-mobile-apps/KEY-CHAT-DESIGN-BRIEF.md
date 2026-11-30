# KEY CHAT — Mobile Design Brief

## Product
KEY CHAT is a premium, local-first, multi-model AI chat and coding workspace. Design mobile-first for iPhone, with responsive desktop continuity.

## Visual direction
- Premium midnight/near-black surfaces, subtle silver structure, restrained emerald and warm gold accents.
- High-contrast readable typography, deliberate spacing, crisp iconography, tactile controls and restrained motion.
- Avoid generic AI gradients, clutter, oversized empty hero areas, cheap glass effects, and decorative animation that harms performance.
- Support light and dark themes; dark is primary.

## Core screens
1. Chat home: conversation timeline, composer, attachments, voice, model selector, tool status and context controls.
2. Projects: project switcher, grouped conversations, project files and persistent context.
3. Model picker: Auto routing plus configured providers/models; clear capability and connection states; never imply a model is connected when it is not.
4. Coding Studio: file tree, editor/preview split, run/test status, diffs and artifact history.
5. Agent & tools: available tools, permissions, pending approvals, action evidence and execution status.
6. Attachments: multi-file queue, previews, upload progress and supported media types.
7. Settings: model connections, privacy, local-first/offline status, appearance, voice and accessibility.

## Interaction requirements
- iPhone safe-area support, keyboard-aware composer, thumb-reachable primary actions, accessible tap targets and reduced-motion support.
- Persistent bottom navigation or compact adaptive navigation; do not hide primary actions behind gestures alone.
- Clear empty, loading, offline, error, permission-denied and disconnected states.
- Per-chat incognito controls are deferred; do not add them in this design pass.
- Keep external sends, spending, publishing, destructive actions and sensitive access behind explicit approval.

## Constraints
- Inspect and preserve the existing app architecture and working features.
- No paid service, API call, account upgrade or spending without explicit owner approval.
- Sleek free trial may cover approximately one design run; stop before any paid step.
- Never fabricate model connectivity, tool execution, metrics or verification.

## Deliverables
Create a cohesive iPhone-first design system and screen set, phone viewport and full-height review screenshots, then propose implementation changes with acceptance checks.
