// Simbolo: una casa con gli angoli smussati che sorride. "Casa venduta, tutto a posto."
export const HOUSE_PATH =
  "M8.6 15.3c0-.9.4-1.7 1.1-2.3l4.6-3.9a2.6 2.6 0 0 1 3.4 0l4.6 3.9c.7.6 1.1 1.4 1.1 2.3v6a2.9 2.9 0 0 1-2.9 2.9h-9a2.9 2.9 0 0 1-2.9-2.9z";
export const SMILE_PATH = "M12.9 18.3c1.7 1.9 4.5 1.9 6.2 0";

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="10" fill="var(--blue)" />
      <path d={HOUSE_PATH} fill="none" stroke="var(--on-blue)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d={SMILE_PATH} fill="none" stroke="var(--on-blue)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`logo${light ? " logo-light" : ""}`}>
      <LogoMark />
      <span className="logo-word">ediligo</span>
    </span>
  );
}
