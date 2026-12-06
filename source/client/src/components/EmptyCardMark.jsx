// Minimalist index-card line drawing for empty level states.

export default function EmptyCardMark() {
    return (
        <svg
            className="state__illustration"
            viewBox="0 0 72 52"
            fill="none"
            aria-hidden="true"
        >
            <rect
                x="14"
                y="6"
                width="48"
                height="34"
                rx="6"
                stroke="currentColor"
                strokeWidth="1.4"
                opacity="0.45"
                transform="rotate(3 38 23)"
            />
            <rect
                x="10"
                y="10"
                width="48"
                height="34"
                rx="6"
                fill="var(--rl-surface)"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <line
                x1="18"
                y1="22"
                x2="46"
                y2="22"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.7"
            />
            <line
                x1="18"
                y1="30"
                x2="38"
                y2="30"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.42"
            />
        </svg>
    )
}
