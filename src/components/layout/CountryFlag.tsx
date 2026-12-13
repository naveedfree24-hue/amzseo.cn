import React from 'react';

export function CountryFlag({
  countryCode,
  className = 'w-5 h-3.5',
}: {
  countryCode: string;
  className?: string;
}) {
  const code = countryCode.toUpperCase();

  const renderFlagGraphic = (): React.ReactNode => {
    switch (code) {
      case 'GB':
        return (
          <>
            <rect width="24" height="16" fill="#012169" />
            <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
            <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.6" />
            <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
          </>
        );
      case 'FR':
        return (
          <>
            <rect width="8" height="16" x="0" fill="#002395" />
            <rect width="8" height="16" x="8" fill="#FFFFFF" />
            <rect width="8" height="16" x="16" fill="#ED2939" />
          </>
        );
      case 'ES':
        return (
          <>
            <rect width="24" height="16" fill="#AA151B" />
            <rect width="24" height="8" y="4" fill="#F1BF00" />
            <rect width="2.4" height="3.2" x="5.5" y="6.4" rx="0.5" fill="#AA151B" />
          </>
        );
      case 'DE':
        return (
          <>
            <rect width="24" height="5.34" y="0" fill="#000000" />
            <rect width="24" height="5.34" y="5.33" fill="#DD0000" />
            <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
          </>
        );
      case 'IT':
        return (
          <>
            <rect width="8" height="16" x="0" fill="#009246" />
            <rect width="8" height="16" x="8" fill="#FFFFFF" />
            <rect width="8" height="16" x="16" fill="#CE2B37" />
          </>
        );
      case 'BR':
        return (
          <>
            <rect width="24" height="16" fill="#009C3B" />
            <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
            <circle cx="12" cy="8" r="3.2" fill="#002776" />
          </>
        );
      case 'NL':
        return (
          <>
            <rect width="24" height="5.34" y="0" fill="#AE1C28" />
            <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
            <rect width="24" height="5.34" y="10.66" fill="#21468B" />
          </>
        );
      case 'TR':
        return (
          <>
            <rect width="24" height="16" fill="#E30A17" />
            <circle cx="9.6" cy="8" r="4" fill="#FFFFFF" />
            <circle cx="10.8" cy="8" r="3.2" fill="#E30A17" />
            <polygon points="14.5,8 16,8.6 15.4,7 16.5,6 15,6" fill="#FFFFFF" />
          </>
        );
      case 'SA':
        return (
          <>
            <rect width="24" height="16" fill="#006C35" />
            <rect x="6" y="5" width="12" height="2.2" rx="1" fill="#FFFFFF" />
            <rect x="6" y="10.2" width="12" height="1.2" rx="0.6" fill="#FFFFFF" />
          </>
        );
      case 'PK':
        return (
          <>
            <rect width="24" height="16" fill="#01411C" />
            <rect width="6.5" height="16" x="0" fill="#FFFFFF" />
            <circle cx="15" cy="8" r="4" fill="#FFFFFF" />
            <circle cx="16.2" cy="7.3" r="3.2" fill="#01411C" />
            <polygon points="17.2,6.2 17.7,7.6 19,7.6 18,8.4 18.4,9.6 17.2,8.8 16,9.6 16.4,8.4 15.4,7.6 16.7,7.6" fill="#FFFFFF" />
          </>
        );
      case 'IN':
        return (
          <>
            <rect width="24" height="5.34" y="0" fill="#FF9933" />
            <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
            <rect width="24" height="5.34" y="10.66" fill="#138808" />
            <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.8" />
            <circle cx="12" cy="8" r="0.6" fill="#000080" />
          </>
        );
      case 'BD':
        return (
          <>
            <rect width="24" height="16" fill="#006A4E" />
            <circle cx="10.8" cy="8" r="4.6" fill="#F42A41" />
          </>
        );
      case 'CN':
        return (
          <>
            <rect width="24" height="16" fill="#DE2910" />
            <polygon points="4.8,2.5 5.4,4.4 7.3,4.4 5.8,5.5 6.3,7.3 4.8,6.2 3.3,7.3 3.8,5.5 2.3,4.4 4.2,4.4" fill="#FFDE00" />
            <circle cx="9.2" cy="2.6" r="0.65" fill="#FFDE00" />
            <circle cx="10.4" cy="4.2" r="0.65" fill="#FFDE00" />
            <circle cx="10.2" cy="6.2" r="0.65" fill="#FFDE00" />
            <circle cx="8.8" cy="7.6" r="0.65" fill="#FFDE00" />
          </>
        );
      case 'JP':
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="4.4" fill="#BC002D" />
          </>
        );
      case 'KR':
        return (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="4" fill="#CD2E3A" />
            <path d="M8 8 A4 4 0 0 0 16 8 A2 2 0 0 1 12 8 A2 2 0 0 0 8 8 Z" fill="#0047A0" />
            <path d="M4.2 3.2 L6.5 5 M17.5 3.2 L19.8 5 M4.2 12.8 L6.5 11 M17.5 12.8 L19.8 11" stroke="#111111" strokeWidth="1.2" />
          </>
        );
      case 'PL':
        return (
          <>
            <rect width="24" height="8" y="0" fill="#FFFFFF" />
            <rect width="24" height="8" y="8" fill="#DC143C" />
          </>
        );
      case 'RU':
        return (
          <>
            <rect width="24" height="5.34" y="0" fill="#FFFFFF" />
            <rect width="24" height="5.34" y="5.33" fill="#0039A6" />
            <rect width="24" height="5.34" y="10.66" fill="#D52B1E" />
          </>
        );
      case 'UA':
        return (
          <>
            <rect width="24" height="8" y="0" fill="#0057B7" />
            <rect width="24" height="8" y="8" fill="#FFD700" />
          </>
        );
      case 'ID':
        return (
          <>
            <rect width="24" height="8" y="0" fill="#CE1126" />
            <rect width="24" height="8" y="8" fill="#FFFFFF" />
          </>
        );
      case 'VN':
        return (
          <>
            <rect width="24" height="16" fill="#DA251D" />
            <polygon points="12,3.4 13.1,6.8 16.6,6.8 13.8,8.8 14.9,12.2 12,10.2 9.1,12.2 10.2,8.8 7.4,6.8 10.9,6.8" fill="#FFFF00" />
          </>
        );
      case 'TH':
        return (
          <>
            <rect width="24" height="16" fill="#A51931" />
            <rect width="24" height="10.6" y="2.7" fill="#F4F5F8" />
            <rect width="24" height="5.4" y="5.3" fill="#2D2A4A" />
          </>
        );
      case 'SE':
        return (
          <>
            <rect width="24" height="16" fill="#006AA7" />
            <rect x="7" width="3.2" height="16" fill="#FECC00" />
            <rect y="6.4" width="24" height="3.2" fill="#FECC00" />
          </>
        );
      case 'GR':
        return (
          <>
            <rect width="24" height="16" fill="#0D5EAF" />
            <rect y="2" width="24" height="1.8" fill="#FFFFFF" />
            <rect y="5.6" width="24" height="1.8" fill="#FFFFFF" />
            <rect y="9.2" width="24" height="1.8" fill="#FFFFFF" />
            <rect y="12.8" width="24" height="1.8" fill="#FFFFFF" />
            <rect width="10" height="9" fill="#0D5EAF" />
            <rect x="4" width="2" height="9" fill="#FFFFFF" />
            <rect y="3.5" width="10" height="2" fill="#FFFFFF" />
          </>
        );
      default:
        return <rect width="24" height="16" fill="#6B442A" />;
    }
  };

  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[2px] ring-1 ring-black/15 shrink-0`}
      aria-hidden="true"
    >
      {renderFlagGraphic()}
    </svg>
  );
}
