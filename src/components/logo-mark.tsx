export default function LogoMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M30 80 A50 50 0 0 1 130 80" stroke="#ffd9ba" strokeWidth="16" strokeLinecap="round" />
      <path d="M130 80 A50 50 0 0 1 30 80" stroke="#e6785f" strokeWidth="16" strokeLinecap="round" />
      <polygon points="136,66 154,80 136,94" fill="#ffd9ba" />
      <polygon points="24,94 6,80 24,66" fill="#e6785f" />
    </svg>
  );
}
