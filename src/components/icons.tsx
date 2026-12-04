type IconProps = { size?: number }

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
})

export const IconHome = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20h14V9.5" />
    <path d="M10 20v-5h4v5" />
  </svg>
)

export const IconUsers = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <path d="M16 5.4a3 3 0 0 1 0 5.6" />
    <path d="M18 14.6c2 .7 3 2.6 3 5.4" />
  </svg>
)

export const IconCup = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z" />
    <path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16" />
    <path d="M7 3v2M11 3v2" />
  </svg>
)

export const IconBook = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" />
    <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5" />
  </svg>
)

export const IconGame = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <rect x="2.5" y="7" width="19" height="10" rx="3" />
    <path d="M7 10v4M5 12h4" />
    <circle cx="16" cy="11" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="18.4" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)

export const IconTicket = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M3 9V7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 6v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a2.5 2.5 0 0 0 0-6Z" />
    <path d="M12 6.5v11" strokeDasharray="2 2" />
  </svg>
)

export const IconChart = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M4 20V4" />
    <path d="M4 20h16" />
    <path d="M8 16v-4M12 16V7M16 16v-6" />
  </svg>
)

export const IconGear = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
  </svg>
)

export const IconSpark = ({ size = 16 }: IconProps) => (
  <svg {...base(size)} className="nav-icon">
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
  </svg>
)
