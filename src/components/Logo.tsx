// Quiz'Em logo: monogram tile + wordmark lockup.
export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <rect x="1" y="1" width="46" height="46" rx="12" fill="#5e1224" />
      <rect x="1" y="1" width="46" height="46" rx="12" fill="none" stroke="#3d0a16" strokeWidth="1.5" />
      <text
        x="24" y="31"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, serif"
        fontWeight="900"
        fontSize="24"
        fill="#faf6ef"
      >Q</text>
      <text
        x="35" y="20"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, serif"
        fontWeight="700"
        fontSize="15"
        fill="#b98a2f"
      >’</text>
      <rect x="12" y="36" width="24" height="2.5" rx="1.25" fill="#b98a2f" />
    </svg>
  );
}

export function LogoLockup({ dateLine }: { dateLine?: string }) {
  return (
    <div className="logo-lockup">
      <LogoMark size={46} />
      <div className="logo-text">
        <div className="logo-word">Quiz<span className="apos">&rsquo;</span>Em</div>
        <div className="logo-kicker">The Daily Puzzle Portfolio</div>
        {dateLine && <p className="dateline">{dateLine}</p>}
      </div>
    </div>
  );
}
