/**
 * Minimal Apple Store–style line-art icons for workload preset tiles.
 * Pure monochrome/graphite vector geometry — zero emojis or generic clutter.
 */
export function PresetGlyph({ id, active }) {
  const stroke = active ? "#0071e3" : "#1d1d1f";
  const subtle = active ? "rgba(0,113,227,0.14)" : "rgba(0,0,0,0.05)";

  switch (id) {
    case "collegeErp":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <rect x="7" y="10" width="32" height="26" rx="5" fill={subtle} stroke={stroke} strokeWidth="1.6" />
          <line x1="7" y1="18" x2="39" y2="18" stroke={stroke} strokeWidth="1.4" />
          <line x1="15" y1="25" x2="31" y2="25" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="15" y1="30" x2="25" y2="30" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.55" />
          <circle cx="12" cy="14" r="1.3" fill={stroke} />
          <circle cx="16.5" cy="14" r="1.3" fill={stroke} fillOpacity="0.45" />
        </svg>
      );
    case "foodDelivery":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <rect x="7" y="10" width="32" height="26" rx="5" fill={subtle} />
          <path
            d="M10 29c3 0 4-6 6.5-6s3.5 4 5.5 4 3.2-13 5.5-13 3.5 11 5.5 11 2.2-5 3.8-5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="27.5" cy="14" r="2.2" fill={active ? "#0071e3" : "#34c759"} />
        </svg>
      );
    case "saasStartup":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <rect x="10" y="9" width="26" height="10" rx="3" fill={subtle} stroke={stroke} strokeWidth="1.5" />
          <rect x="10" y="21" width="26" height="16" rx="3" fill="#fff" stroke={stroke} strokeWidth="1.5" />
          <line x1="15" y1="27" x2="26" y2="27" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="15" y1="32" x2="21" y2="32" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.45" />
          <circle cx="31" cy="29.5" r="2.2" fill={stroke} fillOpacity="0.2" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case "campusLibrary":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <path
            d="M23 7L35 12v10.5c0 8-5.1 13.4-12 16-6.9-2.6-12-8-12-16V12L23 7Z"
            fill={subtle}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="18.5" y="21" width="9" height="7" rx="1.8" stroke={stroke} strokeWidth="1.5" />
          <path d="M20.5 21v-2.2a2.5 2.5 0 0 1 5 0V21" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "flashSalePaaS":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <rect x="7" y="10" width="32" height="26" rx="5" fill={subtle} />
          <path
            d="M11 31h6l3.5-15 3.8 18 3.2-10 2.5 7h5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "aiLabCompute":
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <rect x="13" y="13" width="20" height="20" rx="4.5" fill={subtle} stroke={stroke} strokeWidth="1.6" />
          <rect x="18.5" y="18.5" width="9" height="9" rx="2" stroke={stroke} strokeWidth="1.4" />
          <path
            d="M18 9v4M23 9v4M28 9v4M18 33v4M23 33v4M28 33v4M9 18h4M9 23h4M9 28h4M33 18h4M33 23h4M33 28h4"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
          <circle cx="23" cy="12" r="3.6" fill={subtle} stroke={stroke} strokeWidth="1.6" />
          <circle cx="12" cy="31" r="3.6" fill={subtle} stroke={stroke} strokeWidth="1.6" />
          <circle cx="34" cy="31" r="3.6" fill={subtle} stroke={stroke} strokeWidth="1.6" />
          <path
            d="M21 15l-7 13M25 15l7 13M15.6 31h14.8"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
