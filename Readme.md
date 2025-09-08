bench-sales-ui/
├─ public/
│  ├─ favicon.ico
│  └─ robots.txt
├─ src/
│  ├─ app/
│  │  ├─ main.tsx                # App bootstrap (MSAL Provider, QueryClientProvider, Theme)
│  │  ├─ AppShell.tsx            # Layout (TopNav, LeftNav, Outlet)
│  │  └─ routes.tsx              # Route config (lazy loaded)
│  │
│  ├─ auth/
│  │  ├─ msalClient.ts           # MSAL PublicClientApplication factory
│  │  ├─ AuthGuard.tsx           # ProtectedRoute wrapper
│  │  └─ useAuth.ts              # Hook: user, roles, token acquisition
│  │
│  ├─ theme/
│  │  ├─ index.ts                # MUI theme (light/dark, tokens, palette)
│  │  └─ tokens.ts               # Color, spacing, typography scales
│  │
│  ├─ lib/
│  │  ├─ queryClient.ts          # React Query client and base fetcher
│  │  ├─ fetcher.ts              # Fetch wrapper (injects auth, handles errors)
│  │  ├─ form.ts                 # RHF + Zod helpers
│  │  └─ utils.ts                # Misc utils (date, score formatting, etc.)
│  │
│  ├─ store/                     # Zustand stores (ephemeral UI state only)
│  │  ├─ useUiStore.ts           # Drawers, density, theme, toasts
│  │  ├─ useSearchStore.ts       # JD text, α slider, saved filters
│  │  └─ useShortlistStore.ts    # Local shortlist tray
│  │
│  ├─ api/                       # API layer (typed), currently backed by mocks
│  │  ├─ candidates.ts
│  │  ├─ cases.ts
│  │  ├─ search.ts
│  │  ├─ comms.ts
│  │  └─ index.ts                # Export & base URLs
│  │
│  ├─ contracts/                 # Request/response interfaces (imported from packages/types later)
│  │  ├─ Candidate.ts
│  │  ├─ Case.ts
│  │  ├─ Search.ts
│  │  ├─ Comms.ts
│  │  └─ Audit.ts
│  │
│  ├─ mocks/                     # UI-only stage: realistic mock data & handlers
│  │  ├─ server.ts               # MSW (Mock Service Worker) setup
│  │  ├─ handlers/
│  │  │  ├─ candidates.ts
│  │  │  ├─ cases.ts
│  │  │  ├─ search.ts
│  │  │  └─ comms.ts
│  │  └─ data/
│  │     ├─ candidates.json
│  │     ├─ cases.json
│  │     ├─ notes.json
│  │     ├─ comms_log.json
│  │     └─ audit_log.json
│  │
│  ├─ components/                # Reusable, brandable building blocks
│  │  ├─ layout/
│  │  │  ├─ TopNav.tsx
│  │  │  ├─ LeftNav.tsx
│  │  │  ├─ EnvironmentBadge.tsx
│  │  │  └─ FeatureFlagBadge.tsx
│  │  ├─ primitives/             # Buttons, chips, tags, field wrappers
│  │  ├─ feedback/               # Toast, Snackbar, ConfirmDialog, Skeletons
│  │  └─ charts/                 # Small KPI charts (Recharts)
│  │
│  ├─ features/                  # Vertical slices (route-aligned)
│  │  ├─ dashboard/
│  │  │  ├─ pages/DashboardPage.tsx
│  │  │  ├─ components/KpiCard.tsx
│  │  │  ├─ components/CaseBoard.tsx      # dnd-kit lanes
│  │  │  └─ components/CaseCard.tsx
│  │  ├─ search/
│  │  │  ├─ pages/SearchPage.tsx
│  │  │  ├─ components/SearchBar.tsx
│  │  │  ├─ components/FacetPanel.tsx
│  │  │  ├─ components/ResultItem.tsx
│  │  │  ├─ components/WhyMatch.tsx
│  │  │  └─ components/ShortlistTray.tsx
│  │  ├─ candidates/
│  │  │  ├─ pages/CandidatesPage.tsx
│  │  │  ├─ pages/CandidateDetailPage.tsx
│  │  │  ├─ components/CandidateGrid.tsx   # MUI DataGrid
│  │  │  ├─ components/CandidateHeader.tsx
│  │  │  ├─ components/CandidateForm.tsx   # RHF + Zod
│  │  │  ├─ components/DocsPanel.tsx
│  │  │  └─ components/HistoryDiff.tsx
│  │  ├─ cases/
│  │  │  ├─ pages/CaseDetailPage.tsx
│  │  │  ├─ components/CaseHeader.tsx
│  │  │  └─ components/CaseTimeline.tsx
│  │  ├─ comms/
│  │  │  ├─ pages/CommsPage.tsx
│  │  │  ├─ components/CommsEditor.tsx     # Tiptap + tokens
│  │  │  ├─ components/RecipientPicker.tsx
│  │  │  └─ components/EmailPreview.tsx
│  │  └─ audit/
│  │     └─ pages/AuditPage.tsx
│  │
│  ├─ hooks/
│  │  ├─ useCandidates.ts         # React Query hooks (list/detail/history)
│  │  ├─ useCases.ts
│  │  ├─ useSearch.ts
│  │  └─ useComms.ts
│  │
│  ├─ pages/                      # Route shells for lazy boundaries
│  │  ├─ LoginPage.tsx
│  │  ├─ NotFoundPage.tsx
│  │  └─ ErrorBoundary.tsx
│  │
│  ├─ styles/
│  │  └─ globals.css              # Minimal resets; MUI handles most styling
│  │
│  ├─ env.d.ts                    # Types for import.meta.env
│  └─ vite-env.d.ts
│
├─ .env.example                   # MSAL and API envs (sample)
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
