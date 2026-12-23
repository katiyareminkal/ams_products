// =============================================================================
// AMS PRODUCTS — CATALOG CONFIGURATION
// =============================================================================
// Simple one-time full-access setup:
// Each product needs just ONE `buyUrl` (Gumroad, Lemon Squeezy, Dodo, Stripe)
// and ONE `demoUrl`. Edit this file to add, update, or remove your software.
// =============================================================================

window.AMS_STORE = {
  brandName: "AMS Products",
  tagline: "Software Showcase",
  announcement: "One-time purchase — full access, clean source code, live demos & instant downloads.",
  contactEmail: "support@amsproducts.com",
  categories: [
    { id: "all", label: "All Products" },
    { id: "web-apps", label: "Web Apps" },
    { id: "mobile-apps", label: "Mobile Apps" },
    { id: "desktop", label: "Desktop Software" },
    { id: "apis-scripts", label: "APIs & Scripts" },
    { id: "ui-kits", label: "UI Kits" }
  ],
  trendingTags: ["SaaS", "CRM", "Flutter", "Electron", "AI", "POS", "Next.js", "REST API"],
  products: [
    {
      id: "pulse-crm",
      name: "PulseCRM Pro — SaaS Analytics & Pipeline",
      shortTitle: "PulseCRM Pro",
      category: "web-apps",
      categoryLabel: "Web Apps",
      version: "v3.2.0",
      updatedAt: "Dec 18, 2026",
      releaseDate: "2026-12-18",
      price: 59,
      originalPrice: 79,
      rating: 4.9,
      reviews: 184,
      sales: 2410,
      badge: "Bestseller",
      badgeType: "hot",
      featured: true,
      tagline: "Multi-tenant CRM, revenue analytics, deal pipelines, and automated invoicing built for modern SaaS teams.",
      description: "PulseCRM Pro is a production-ready full-stack web application designed to help agencies, startups, and B2B teams manage leads, automate follow-ups, visualize MRR/ARR growth, and send branded invoices in minutes. Includes clean TypeScript architecture, role-based access control, webhooks, and Stripe billing out of the box.",
      thumbnail: "assets/thumb-crm.jpg",
      gradient: "linear-gradient(135deg, #e0e7ff 0%, #f1f5f9 100%)",
      demoUrl: "https://demo.example.com/pulsecrm",
      buyUrl: "https://buy.example.com/pulsecrm",
      docsUrl: "https://docs.example.com/pulsecrm",
      fileSize: "48 MB",
      included: "Full source code + docs + updates",
      tags: ["SaaS", "CRM", "Next.js", "Analytics", "TypeScript"],
      stack: ["Next.js 15", "TypeScript", "PostgreSQL", "Prisma", "Tailwind CSS"],
      compatibility: ["Node.js 20+", "Docker", "Vercel", "AWS / VPS"],
      features: [
        "Multi-tenant workspaces with team roles & permissions (RBAC)",
        "Visual drag-and-drop Kanban sales pipeline with revenue forecasting",
        "Real-time KPI dashboard with MRR, churn, LTV, and cohort charts",
        "Automated recurring invoicing, PDF export & Stripe webhook sync",
        "Built-in email templates, activity timeline & CSV bulk import/export",
        "Light & dark themes with full mobile responsiveness"
      ],
      changelog: [
        {
          version: "v3.2.0",
          date: "Dec 18, 2026",
          notes: [
            "Added AI-assisted deal summary cards inside contact drawers",
            "Upgraded dashboard charting engine for 2x faster rendering",
            "Fixed timezone edge case in recurring invoice scheduler"
          ]
        },
        {
          version: "v3.1.0",
          date: "Oct 04, 2026",
          notes: [
            "Introduced custom webhook builder for Slack & Zapier integrations",
            "Added multi-currency support (USD, EUR, GBP, INR)"
          ]
        },
        {
          version: "v3.0.0",
          date: "Jul 22, 2026",
          notes: [
            "Complete migration to Next.js 15 App Router & React Server Components",
            "Redesigned sidebar navigation and keyboard command palette"
          ]
        }
      ]
    },
    {
      id: "finflow-mobile",
      name: "FinFlow — Personal Finance & Wallet App",
      shortTitle: "FinFlow Mobile",
      category: "mobile-apps",
      categoryLabel: "Mobile Apps",
      version: "v2.4.1",
      updatedAt: "Dec 12, 2026",
      releaseDate: "2026-12-12",
      price: 49,
      originalPrice: 69,
      rating: 4.8,
      reviews: 129,
      sales: 1680,
      badge: "New",
      badgeType: "new",
      featured: false,
      tagline: "Cross-platform iOS & Android banking, budgeting, and expense tracker built with Flutter.",
      description: "Launch a polished fintech or personal budgeting app in days instead of months. FinFlow ships with 45+ pixel-perfect screens, biometric login, interactive spending ring charts, bill reminders, smart savings goals, and clean BLoC state management ready for your REST or Firebase backend.",
      thumbnail: "assets/thumb-fintech.jpg",
      gradient: "linear-gradient(135deg, #d1fae5 0%, #e2e8f0 100%)",
      demoUrl: "https://demo.example.com/finflow",
      buyUrl: "https://buy.example.com/finflow",
      docsUrl: "https://docs.example.com/finflow",
      fileSize: "62 MB",
      included: "Full source code + docs + updates",
      tags: ["Flutter", "Mobile", "Fintech", "iOS", "Android"],
      stack: ["Flutter 3.24", "Dart", "BLoC", "Firebase Auth", "Hive Local DB"],
      compatibility: ["iOS 15+", "Android 10+", "Xcode 15+", "Android Studio"],
      features: [
        "45+ crafted fintech screens with smooth hero & chart animations",
        "Biometric authentication (Face ID / Fingerprint) & PIN lock screen",
        "Multi-wallet balance tracking, spending categories & recurring bills",
        "Monthly budget targets with smart threshold push notifications",
        "Instant PDF/CSV expense statements and dark mode support"
      ],
      changelog: [
        {
          version: "v2.4.1",
          date: "Dec 12, 2026",
          notes: [
            "Optimized chart animations for 120Hz ProMotion displays",
            "Updated Flutter dependencies for iOS 19 SDK compatibility"
          ]
        },
        {
          version: "v2.4.0",
          date: "Sep 28, 2026",
          notes: [
            "Added split-bill calculator and shared group wallets",
            "New receipt scanner UI flow"
          ]
        }
      ]
    },
    {
      id: "apiforge-desktop",
      name: "APIForge Studio — Desktop API & Workflow Client",
      shortTitle: "APIForge Studio",
      category: "desktop",
      categoryLabel: "Desktop Software",
      version: "v1.9.4",
      updatedAt: "Dec 09, 2026",
      releaseDate: "2026-12-09",
      price: 39,
      originalPrice: null,
      rating: 4.9,
      reviews: 96,
      sales: 1320,
      badge: "Featured",
      badgeType: "featured",
      featured: false,
      tagline: "Fast, local-first desktop app for testing REST, GraphQL, and WebSocket workflows with zero cloud lock-in.",
      description: "Built for developers who want speed and privacy. APIForge Studio is a native-feeling Electron desktop application featuring visual request chaining, environment variables, encrypted local collections, instant cURL/fetch code generation, and Git-friendly JSON exports.",
      thumbnail: "assets/thumb-desktop.jpg",
      gradient: "linear-gradient(135deg, #1e293b 0%, #312e81 100%)",
      demoUrl: "https://demo.example.com/apiforge",
      buyUrl: "https://buy.example.com/apiforge",
      docsUrl: "https://docs.example.com/apiforge",
      fileSize: "118 MB",
      included: "Full source code + installers + updates",
      tags: ["Electron", "Desktop", "API", "Developer Tools"],
      stack: ["Electron 32", "React 19", "TypeScript", "SQLite", "Vite"],
      compatibility: ["Windows 10/11", "macOS (Intel & Apple Silicon)", "Linux AppImage"],
      features: [
        "Local-first REST, GraphQL, gRPC, and WebSocket request builder",
        "Visual node-based workflow chaining to pass tokens between endpoints",
        "Git-syncable JSON collections & zero mandatory cloud account",
        "One-click snippet generator (cURL, JS fetch, Axios, Python, Go)",
        "Built-in latency benchmarks and response diff viewer"
      ],
      changelog: [
        {
          version: "v1.9.4",
          date: "Dec 09, 2026",
          notes: [
            "Reduced cold startup time by 42% on Windows and macOS",
            "Added WebSocket message filtering and JSON pretty-print"
          ]
        },
        {
          version: "v1.9.0",
          date: "Aug 19, 2026",
          notes: [
            "Added OAuth 2.0 PKCE automatic token refresh",
            "Introduced Postman & OpenAPI 3.1 one-click importer"
          ]
        }
      ]
    },
    {
      id: "quickpos-retail",
      name: "QuickPOS — Cloud Retail & Cafe POS System",
      shortTitle: "QuickPOS",
      category: "web-apps",
      categoryLabel: "Web Apps",
      version: "v2.8.0",
      updatedAt: "Nov 29, 2026",
      releaseDate: "2026-11-29",
      price: 69,
      originalPrice: 99,
      rating: 4.8,
      reviews: 152,
      sales: 1940,
      badge: "Updated",
      badgeType: "updated",
      featured: false,
      tagline: "Fast touch-friendly point of sale, barcode scanning, inventory alerts, and shift reporting.",
      description: "QuickPOS turns any tablet, laptop, or desktop browser into a fast retail or restaurant checkout terminal. Works seamlessly with thermal receipt printers, barcode scanners, and offline mode so you never lose a sale during internet outages.",
      thumbnail: "assets/thumb-pos.jpg",
      gradient: "linear-gradient(135deg, #ffedd5 0%, #fef3c7 100%)",
      demoUrl: "https://demo.example.com/quickpos",
      buyUrl: "https://buy.example.com/quickpos",
      docsUrl: "https://docs.example.com/quickpos",
      fileSize: "54 MB",
      included: "Full source code + docs + updates",
      tags: ["POS", "SaaS", "Inventory", "Retail", "PWA"],
      stack: ["React", "Node.js", "Express", "PostgreSQL", "PWA Offline Sync"],
      compatibility: ["Chrome / Safari / Edge", "iPad & Android Tablets", "Thermal Printers"],
      features: [
        "Offline-first PWA checkout with automatic cloud sync on reconnect",
        "Touch-optimized product grid with variants, modifiers & discounts",
        "USB/Bluetooth barcode scanner support and ESC/POS thermal receipts",
        "Low-stock alerts, supplier purchase orders & batch tracking",
        "End-of-day Z-reports, cashier shifts & tax breakdowns"
      ],
      changelog: [
        {
          version: "v2.8.0",
          date: "Nov 29, 2026",
          notes: [
            "Added kitchen display system (KDS) view for cafes & restaurants",
            "Improved barcode scan debounce for rapid checkout"
          ]
        }
      ]
    },
    {
      id: "scribe-ai",
      name: "ScribeAI — AI Workspace & Prompt Studio",
      shortTitle: "ScribeAI",
      category: "web-apps",
      categoryLabel: "Web Apps",
      version: "v2.1.0",
      updatedAt: "Dec 15, 2026",
      releaseDate: "2026-12-15",
      price: 55,
      originalPrice: 75,
      rating: 4.9,
      reviews: 114,
      sales: 1490,
      badge: "New",
      badgeType: "new",
      featured: false,
      tagline: "Launch your own AI SaaS with multi-model streaming, credit billing, prompt templates, and document export.",
      description: "ScribeAI is a turnkey AI content and workflow web app starter kit. Connect any OpenAI-compatible, Gemini, or Anthropic API key and start serving users with streaming chat, saved workspaces, usage-based credit metering, and team seats.",
      thumbnail: "assets/thumb-ai.jpg",
      gradient: "linear-gradient(135deg, #ede9fe 0%, #f8fafc 100%)",
      demoUrl: "https://demo.example.com/scribeai",
      buyUrl: "https://buy.example.com/scribeai",
      docsUrl: "https://docs.example.com/scribeai",
      fileSize: "41 MB",
      included: "Full source code + docs + updates",
      tags: ["AI", "SaaS", "Next.js", "Automation"],
      stack: ["Next.js 15", "TypeScript", "AI SDK", "Supabase", "Stripe"],
      compatibility: ["OpenAI / Gemini / Anthropic", "Vercel", "Docker"],
      features: [
        "Unified multi-model streaming UI with markdown & code syntax highlighting",
        "Reusable prompt template library with dynamic variables",
        "Built-in token/credit usage tracking & Stripe subscription tiers",
        "Folder-based document history with Markdown, PDF & DOCX export",
        "Admin dashboard with cost analytics and API rate limiting"
      ],
      changelog: [
        {
          version: "v2.1.0",
          date: "Dec 15, 2026",
          notes: [
            "Added structured workflow chains for multi-step content pipelines",
            "Improved streaming token counter accuracy"
          ]
        }
      ]
    },
    {
      id: "taskly-mobile",
      name: "Taskly — Team Kanban & Daily Planner App",
      shortTitle: "Taskly App",
      category: "mobile-apps",
      categoryLabel: "Mobile Apps",
      version: "v1.6.2",
      updatedAt: "Nov 18, 2026",
      releaseDate: "2026-11-18",
      price: 29,
      originalPrice: 45,
      rating: 4.7,
      reviews: 78,
      sales: 1050,
      badge: "Deal",
      badgeType: "deal",
      featured: false,
      tagline: "Sleek mobile task boards, focus timer, calendar agenda, and offline sync for teams & solo makers.",
      description: "Taskly blends minimal personal planning with lightweight team Kanban boards. Built for crisp 60fps gestures, smooth haptic feedback, and clean modularity so you can rebrand and ship to the App Store or Play Store fast.",
      thumbnail: "assets/thumb-tasks.svg",
      gradient: "linear-gradient(135deg, #e0f2fe 0%, #f8fafc 100%)",
      demoUrl: "https://demo.example.com/taskly",
      buyUrl: "https://buy.example.com/taskly",
      docsUrl: "https://docs.example.com/taskly",
      fileSize: "38 MB",
      included: "Full source code + docs + updates",
      tags: ["Flutter", "Mobile", "Productivity", "Kanban"],
      stack: ["React Native / Expo", "TypeScript", "Zustand", "AsyncStorage"],
      compatibility: ["iOS 15+", "Android 10+", "Expo Go"],
      features: [
        "Gesture-driven Kanban boards with priority labels & checklists",
        "Integrated Pomodoro focus timer with daily streak insights",
        "Clean agenda timeline view with push reminder scheduling",
        "Offline-first local storage with cloud sync adapter"
      ],
      changelog: [
        {
          version: "v1.6.2",
          date: "Nov 18, 2026",
          notes: [
            "Added tablet split-view layout for iPadOS and Android tablets",
            "Refined drag-and-drop card haptics"
          ]
        }
      ]
    },
    {
      id: "launchpad-api",
      name: "LaunchPad Auth & REST API Boilerplate",
      shortTitle: "LaunchPad API",
      category: "apis-scripts",
      categoryLabel: "APIs & Scripts",
      version: "v3.0.1",
      updatedAt: "Dec 02, 2026",
      releaseDate: "2026-12-02",
      price: 0,
      originalPrice: null,
      rating: 4.9,
      reviews: 211,
      sales: 3840,
      badge: "Free",
      badgeType: "free",
      featured: false,
      tagline: "Production-hardened Node.js REST API starter with JWT refresh auth, RBAC, Swagger docs, and Docker.",
      description: "Skip boilerplate setup on every new backend project. LaunchPad API gives you clean layered architecture, request validation, structured logging, rate limiting, email verification, and automated tests — completely free for personal & commercial projects.",
      thumbnail: "assets/thumb-api.svg",
      gradient: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
      demoUrl: "https://demo.example.com/launchpad-api",
      buyUrl: "https://buy.example.com/launchpad-api",
      docsUrl: "https://docs.example.com/launchpad-api",
      fileSize: "14 MB",
      included: "Free full source code + docs",
      tags: ["REST API", "Node.js", "TypeScript", "Docker", "Free"],
      stack: ["Node.js 20", "Fastify", "TypeScript", "Zod", "OpenAPI 3.1"],
      compatibility: ["PostgreSQL", "Redis", "Docker Compose", "Linux / macOS / Windows"],
      features: [
        "JWT access + rotating HTTP-only refresh token authentication",
        "Zod schema validation with auto-generated Swagger / OpenAPI docs",
        "Pre-configured Redis rate limiting, CORS & Helmet security headers",
        "One-command Docker Compose setup with migrations and seed data"
      ],
      changelog: [
        {
          version: "v3.0.1",
          date: "Dec 02, 2026",
          notes: [
            "Switched default router to Fastify for higher RPS throughput",
            "Added passkey / WebAuthn example integration"
          ]
        }
      ]
    },
    {
      id: "ams-design-kit",
      name: "AMS UI — 320+ Web & Dashboard Components",
      shortTitle: "AMS UI Kit",
      category: "ui-kits",
      categoryLabel: "UI Kits",
      version: "v4.0.0",
      updatedAt: "Dec 20, 2026",
      releaseDate: "2026-12-20",
      price: 35,
      originalPrice: 49,
      rating: 4.9,
      reviews: 143,
      sales: 2150,
      badge: "Bestseller",
      badgeType: "hot",
      featured: false,
      tagline: "Clean Figma design system paired with copy-paste HTML, Tailwind CSS & React components.",
      description: "Build cohesive SaaS apps, marketplaces, and admin panels twice as fast. AMS UI bundles 320+ accessible components, 60+ page templates, semantic light/dark design tokens, and responsive auto-layout Figma frames.",
      thumbnail: "assets/thumb-uikit.jpg",
      gradient: "linear-gradient(135deg, #f1f5f9 0%, #e0f2fe 100%)",
      demoUrl: "https://demo.example.com/ams-ui",
      buyUrl: "https://buy.example.com/ams-ui",
      docsUrl: "https://docs.example.com/ams-ui",
      fileSize: "86 MB",
      included: "Figma + HTML/React + updates",
      tags: ["UI Kit", "Figma", "Tailwind", "React", "SaaS"],
      stack: ["Figma Variables", "Tailwind CSS v4", "React 19", "HTML5"],
      compatibility: ["Figma", "Next.js", "Vite", "Plain HTML/CSS"],
      features: [
        "320+ production-ready components (tables, modals, forms, navbars, charts)",
        "Semantic color, spacing & typography tokens for instant rebranding",
        "WCAG AA accessible focus states, ARIA roles & keyboard support",
        "60+ prebuilt dashboard, landing page & authentication screens"
      ],
      changelog: [
        {
          version: "v4.0.0",
          date: "Dec 20, 2026",
          notes: [
            "Upgraded all Figma frames to native Variables & dark mode modes",
            "Added Tailwind CSS v4 utility classes and 24 new chart widgets"
          ]
        }
      ]
    }
  ]
};
