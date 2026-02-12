interface Props {
  inline?: boolean
}

export function QuillLoading({ inline }: Props) {
  return (
    <div className={`quill-loading ${inline ? 'quill-inline' : ''}`}>
      <svg viewBox="0 0 120 140" className="quill-svg">
        <defs>
          <linearGradient id="quill-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2c1810" />
            <stop offset="100%" stopColor="#5c4033" />
          </linearGradient>
          <filter id="quill-shadow">
            <feDropShadow dx="2" dy="2" stdDeviation="2" floodOpacity="0.3" />
          </filter>
        </defs>
        <path
          d="M60 10 L65 130 Q60 135 55 130 L50 80 L30 20 Q60 5 90 20 L70 80 Z"
          fill="url(#quill-fill)"
          filter="url(#quill-shadow)"
          className="quill-body"
        />
        <path
          d="M50 80 L55 130 L65 130 L70 80"
          fill="#1a0f0a"
          className="quill-nib"
        />
      </svg>
      {!inline && <p className="quill-text">Writing your future...</p>}
    </div>
  )
}
