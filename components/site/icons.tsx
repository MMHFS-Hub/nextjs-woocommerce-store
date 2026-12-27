type Props = { className?: string };

const line = {
  width: 22,
  height: 22,
  viewBox: "0 0 22 22",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  "aria-hidden": true,
} as const;

export const SearchIcon = (props: Props) => (
  <svg {...line} {...props}>
    <circle cx="9.5" cy="9.5" r="6" />
    <path d="m14 14 4.5 4.5" />
  </svg>
);

export const CloseIcon = (props: Props) => (
  <svg {...line} {...props}>
    <path d="m5 5 12 12M17 5 5 17" />
  </svg>
);

export const MenuIcon = (props: Props) => (
  <svg {...line} {...props}>
    <path d="M3 7.5h16M3 14.5h16" />
  </svg>
);

export const PlusIcon = (props: Props) => (
  <svg {...line} {...props}>
    <path d="M11 4v14M4 11h14" />
  </svg>
);

/** A bag with the outline of a jar. */
export const CartIcon = (props: Props) => (
  <svg {...line} {...props} strokeLinejoin="round">
    <path d="M4 7.5h14l-1 11H5z" />
    <path d="M8 10V6a3 3 0 0 1 6 0v4" />
  </svg>
);
