# Project memory

## Product intent & audience

- **SANAD (سند)**: Arabic-first educational platform; students study with a personal AI tutor. Core feature: "ارفع حقيبتك وادرس مع سند" — upload study materials (PDF, PPT/PPTX, DOC/DOCX, ≤25MB), study via grounded AI chat (Q&A, summaries, quizzes, citations to page/slide/section).
- Dashboard section **"ملفاتي التعليمية"** integrated with the AI assistant.
- **Virtual experiences hub** ("التجارب الافتراضية") with specialization selection covering 7 college specializations: original Marketing virtual store (legacy, untouched) + six new ones — Accounting, Tourism/Hospitality, HR, Computer/IT, Office Administration, Warehouse Management.
- Demo context includes an "entrepreneurship competition".

## Brand personality & voice

- Arabic UI, RTL throughout; friendly student-facing tone; clear Arabic error/status messages.
- Honesty as a value: refuses to invent content not in student files; experiences described as browser-based interactive, never as VR headset support.

## Visual design & UX direction

- Each virtual environment: distinct colors/scene/storyline, intro screen, clickable scene objects (tutor explanations), SANAD AI assistant side panel, exploration progress bar, collapsible concept panels, practical tasks with instant feedback/explanations/score.
- Hub screen cards each open their own environment; "كل البيئات" link at top of each environment returns to selection.
- Scene activities live under "الأنشطة العملية التفاعلية"; entry button label "ادخل البيئة الافتراضية".
- Shared activity player: instructions first → step-by-step decision scenarios → instant feedback with explanation → completion score/message. Same player component reused across all specializations.
- Chat quick-command chips after upload: اشرح لي الحقيبة، لخّص الملف، اشرح الوحدة الأولى، اختبرني من محتوى الملف، اشرح لي هذا الجزء بالتفصيل، ما أهم النقاط التي يجب أن أراجعها؟ — plus free-text.
- Live per-stage progress states (upload → extraction → organization); answers cite sources ("صفحة 3", "الشريحة 2", "قسم: …").
- Lucide icons, Tailwind, `@/` alias (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Entry points to the hub fixed across top menu, homepage, course pages, and student dashboard; every card opens a working environment — no dead buttons anywhere.
- Per-specialization activity sets implemented (real decision-based flows, not mockups): Accounting (vouchers, journal entries, accounting cycle, financial statements, account classification); Tourism (check-in, reservations, service, complaint handling, tourist programs); HR (interviews, CV screening, hiring decisions, employee files, conflict scenarios); IT (components, network setup, troubleshooting, support calls, info-sec); Office Admin (documents/archiving, correspondence, scheduling, office organization); Warehouse (receiving, storage locations, cycle counting/variance, order processing).
- Unavailable activities must show a helpful Arabic message rather than a broken button.
- Extraction engine handles real PDF/Word/PowerPoint text with Arabic + diacritic-insensitive search; never simulates understanding. Out-of-scope questions get refusals listing available topics. AI assistant explanations use uploaded course materials when available.
- Files in private per-student storage; access isolation enforced at database rules level.
- Retrieval → answer-composer pipeline designed for later LLM swap at retrieval step (current engine rule-based — known demo limitation).
- **VR architecture**: each specialization is a self-contained config module; new specializations = one config file + one list entry. All experiences share a runner page modeled on the Marketing store; Marketing experience preserved as-is on its own page/route.
- Environments connect to related college courses and link to the course library; completed tours (when signed in) logged to study sessions on the student dashboard, same as Marketing.
- No static mockups or dead buttons; no VR headset claims; no invented official curriculum content.

## Open questions & assumptions

- Which AI provider will replace the rule-based composer; setup/costs pending.
- Storage quotas/lifecycle beyond 25MB/file undefined.
- Quiz depth and cross-session progress tracking unspecified.
- Future specializations and deeper 3D fidelity (current: browser-based simulation, not true 3D engine) TBD.