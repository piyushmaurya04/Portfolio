export interface Project {
  id: string;
  title: string;
  type: string;
  status?: string;
  featured?: boolean;
  coverImage?: string;
  liveUrl?: string;
  description: string;
  highlights: string[];
  tech: string[];
  repo?: string;
  repoLabel?: string;
}

export const projects: Project[] = [
  {
    id: 'tom',
    title: 'Smylio (Tenant–Owner Management)',
    type: 'Backend · Full Stack',
    status: 'Live',
    featured: true,
    coverImage: '/projects/tenant-owner-management.webp',
    liveUrl: 'https://smylio.onrender.com',
    description:
      'A closed, dual-role landlord–tenant operations platform built with Spring Boot 3, React 18, and Supabase PostgreSQL—featuring automated IST arrears billing, concurrency-safe leases, and zero-trust workspace isolation.',
    highlights: [
      'Dual-Role Workspace Architecture: normalized user_roles table enabling instant workspace switching (Alt + W), cross-workspace alert badges, multi-tab BroadcastChannel sync, and full-page activation.',
      'Hardened Auth & Abuse Protection: 15m in-memory HS256 JWT + rotating SHA-256 HttpOnly refresh cookies with reuse detection, constant-time BCrypt, eviction-safe Bucket4j rate limiting, and Crockford Base32 tenant codes.',
      'Concurrency-Safe Leases & Atomic Payments: PESSIMISTIC_WRITE property locking on lease creation, self-search/self-leasing guards, and conditional UPDATE state transitions (PENDING → LATE → AWAITING_APPROVAL → PAID) returning 409 on races.',
      'Deterministic IST Arrears Billing: injected Asia/Kolkata Clock with 00:00 IST daily @Scheduled billing, month-end clamping, mid-cycle proration (BigDecimal), fine freezing on cash claims, and computed server-side dues.',
      'Operations Portal & Audit Integrity: property/amenity CRUD, maintenance threads with property-ownership comment attribution, scoped notices, and 4px semantic accent-border notifications.',
      'Production-Hardened Monolith: 10-table PostgreSQL schema (ddl-auto=validate), CSP/CSRF origin filters, RemoteIpValve proxy resolution, 100 unit/mock tests, and multi-stage Docker deployment on Render.',
    ],
    tech: [
      'Java 17',
      'Spring Boot 3',
      'Spring Security',
      'PostgreSQL',
      'Hibernate / JPA',
      'React 18',
      'TypeScript',
      'Bucket4j',
      'Docker',
    ],
    repo: 'https://github.com/piyushmaurya04/Smylio/',
  },
  {
    id: 'expense-tracker',
    title: 'Ledger (Expense Tracker)',
    type: 'Full Stack',
    status: 'Live',
    liveUrl: 'https://ledger-mlrg.onrender.com/',
    coverImage: '/projects/ledger.webp',
    description:
      'A personal finance app for organizing income and expenses, tracking budgets, and understanding spending and savings habits.',
    highlights: [
      'Secure accounts with private, protected finance data.',
      'Dashboard overview of income, expenses, and balance.',
      'Record, review, edit, and remove expense and income entries.',
      'Monitor monthly budgets and compare planned spending with actuals.',
      'Explore spending trends and manage profile details.',
    ],
    tech: [],
    repo: 'https://github.com/piyushmaurya04/Expense-Tracker',
  },
  {
    id: 'weather',
    title: 'Weather Application',
    type: 'Full Stack',
    coverImage: '/projects/weather.webp',
    description:
      'A dynamic weather app serving real-time weather data through a Java backend with a responsive client interface.',
    highlights: [
      'Frontend in HTML/CSS/JS with a clean, responsive UI.',
      'Backend in Java JSP & Servlets performing real-time weather lookups.',
    ],
    tech: ['Java', 'JSP', 'Servlets', 'JavaScript', 'CSS'],
    repo: 'https://github.com/piyushmaurya04/Weather-project',
  },
  {
    id: 'netflix',
    title: 'Netflix Clone',
    type: 'Frontend',
    coverImage: '/projects/netflix.webp',
    description:
      'A pixel-faithful replica of the Netflix interface, built to master responsive layout, component structure and interactive UI patterns.',
    highlights: [
      'Responsive hero banner and horizontally scrollable rows.',
      'Hover / card-scaling effects with clean semantic HTML, CSS and vanilla JS.',
    ],
    tech: ['HTML', 'CSS', 'JavaScript'],
    repo: 'https://github.com/piyushmaurya04/Netflix-Clone-',
  },
  {
    id: 'myntra',
    title: 'Myntra Clone',
    type: 'Frontend',
    coverImage: '/projects/myntra.webp',
    description:
      'A responsive e-commerce clone of Myntra featuring a full front-end shopping experience.',
    highlights: [
      'Dynamic product listings with an interactive cart.',
      'Add-to-bag flow with live cart updates and an authentication flow.',
    ],
    tech: ['HTML', 'CSS', 'JavaScript'],
    repoLabel: 'Coming soon',
  },
];
