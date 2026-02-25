/* HIVAL Logo SVG Component */

export default function HivalLogo({
    size = 40,
    color = "currentColor",
    className = "",
}: {
    size?: number;
    color?: string;
    className?: string;
}) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            {/* Círculo exterior */}
            <circle
                cx="50"
                cy="50"
                r="45"
                stroke={color}
                strokeWidth="5"
                fill="none"
            />
            {/* Letra H izquierda */}
            <rect x="22" y="25" width="6" height="50" fill={color} />
            <rect x="22" y="47" width="22" height="6" fill={color} />
            <rect x="38" y="25" width="6" height="50" fill={color} />
            {/* Letra H derecha */}
            <rect x="56" y="25" width="6" height="50" fill={color} />
            <rect x="56" y="47" width="22" height="6" fill={color} />
            <rect x="72" y="25" width="6" height="50" fill={color} />
        </svg>
    );
}
