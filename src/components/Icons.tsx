// Tab bar icons, drawn as simple original line art.
const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, viewBox: '0 0 24 24' }

export const IconStatus = () => (
  <svg {...common}>
    <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
    <circle cx="12" cy="9" r="2.4" />
    <path d="M8 17c.6-2.6 2.1-4 4-4s3.4 1.4 4 4" />
  </svg>
)
export const IconQuests = () => (
  <svg {...common}>
    <rect x="4" y="3" width="16" height="18" rx="1.5" />
    <path d="M8 8l1.5 1.5L12 7M8 13l1.5 1.5L12 12M14 8.5h3M14 13.5h3M8 18h9" />
  </svg>
)
export const IconStats = () => (
  <svg {...common}>
    <path d="M4 20h16" />
    <rect x="5.5" y="11" width="3" height="7" />
    <rect x="10.5" y="6" width="3" height="12" />
    <rect x="15.5" y="9" width="3" height="9" />
  </svg>
)
export const IconSettings = () => (
  <svg {...common}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
  </svg>
)
export const IconShop = () => (
  <svg {...common}>
    <path d="M4 8h16l-1.5 12h-13z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
)
export const IconMoney = () => (
  <svg {...common}>
    <rect x="3" y="6" width="18" height="12" rx="1.5" />
    <circle cx="12" cy="12" r="2.6" />
    <path d="M6.5 9.5v5M17.5 9.5v5" />
  </svg>
)
export const IconBody = () => (
  <svg {...common}>
    <path d="M3 9v6M21 9v6M6 6.5v11M18 6.5v11M6 12h12" />
  </svg>
)
export const IconFuel = () => (
  <svg {...common}>
    <path d="M12 3c3 3.5 6 6.6 6 10.2A6 6 0 0 1 6 13.2C6 9.6 9 6.5 12 3z" />
    <path d="M12 11c1.3 1.5 2.4 2.7 2.4 4a2.4 2.4 0 0 1-4.8 0c0-1.3 1.1-2.5 2.4-4z" />
  </svg>
)
