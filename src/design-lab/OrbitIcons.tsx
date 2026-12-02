import { useContext } from 'react';
import { LegacyNavigationIcon as NavigationIcon, LegacyMomentumMark as MomentumMark, type NavigationIconName } from '../components/NavigationIcon';

import { OrbitIconContext } from './orbitIconContext';
export type OrbitIconName = NavigationIconName | 'momentum';

/** Original vectors for the design study, not replacements for production assets. */
export function OrbitGlyph({ name }: { name: OrbitIconName }) {
  return <svg className="orbit-glyph" data-orbit-icon={name} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === 'momentum' && <>
      <path d="m16 3 11.25 6.5V17M27.25 22.5 16 29 4.75 22.5V15M4.75 9.5 11 5.9" />
      <path d="m16 9 6 7-6 7-6-7 6-7Z" fill="currentColor" fillOpacity=".12" />
      <path d="M16 3v6M22 16h5.25M16 23v6M4.75 16H10" strokeOpacity=".65" />
      <circle cx="27.25" cy="20" r="1.5" stroke="none" fill="currentColor" /><circle cx="4.75" cy="12" r="1.5" stroke="none" fill="currentColor" />
    </>}
    {name === 'home' && <>
      <path d="m5 13 11-9 11 9v13h-8v-8h-6v8H5V13Z" />
    </>}
    {name === 'planner' && <>
      <path d="M7 6h18l3 3v17H4V9l3-3ZM4 12h24M10 3v6M22 3v6" />
      <path d="M9 17h3M18 17h5M9 22h3M18 22h5" />
      <path d="M17 15h7v5h-7z" fill="currentColor" fillOpacity=".12" stroke="none" />
    </>}
    {name === 'chinese' && <g strokeWidth="1.65">
      <path d="M3 12h10v8H3v-8ZM8 8v16M18 11h11M23 8l1 2M19.5 13c1.3 4.7 4.6 8.3 9.5 11M27 13c-1.5 5-5 8.7-10 11" />
    </g>}
    {name === 'athletics' && <>
      <path d="M10 16h12M7 7h3v18H7V7ZM22 7h3v18h-3V7ZM3 11h4v10H3V11ZM25 11h4v10h-4V11Z" />
      <path d="M7 10h3M22 22h3" strokeOpacity=".55" />
    </>}
    {name === 'cooking' && <>
      <path d="M6 16v11h21V16M6 16h4" />
      <path d="M4 5h17v7H11C7 12 4 9 4 5ZM21 5h7v5h-7" fill="currentColor" fillOpacity=".1" />
      <path d="M10 21h13" strokeOpacity=".5" />
      <circle cx="25" cy="7.5" r=".7" fill="currentColor" stroke="none" />
    </>}
    {name === 'finance' && <>
      <path d="M5 5v22h23M9 22l6-7 5 3 8-11M21 7h7v7" />
      <path d="M10 26v-1M16 26v-5M22 26v-3" strokeOpacity=".55" />
    </>}
    {name === 'journal' && <>
      <path d="m16 8-5-2H4v19h7l5 2 5-2h7V6h-7l-5 2ZM16 8v19M8 11h3l2 1M8 16h3l2 1M20 12l2-1h2M20 17l2-1h2" />
    </>}
    {name === 'settings' && <>
      <path d="M12.17 6.76 13.58 6.3 13.74 3.2h4.52l.16 3.1 1.41.46 1.32.67 2.31-2.08 3.19 3.19-2.08 2.31.67 1.32.46 1.41 3.1.16v4.52l-3.1.16-.46 1.41-.67 1.32 2.08 2.31-3.19 3.19-2.31-2.08-1.32.67-1.41.46-.16 3.1h-4.52l-.16-3.1-1.41-.46-1.32-.67-2.31 2.08-3.19-3.19 2.08-2.31-.67-1.32-.46-1.41-3.1-.16v-4.52l3.1-.16.46-1.41.67-1.32-2.08-2.31 3.19-3.19 2.31 2.08 1.32-.67Z" />
      <circle cx="16" cy="16" r="4" />
    </>}
  </svg>;
}

export function OrbitNavigationIcon({ name }: { name: NavigationIconName }) {
  const custom = useContext(OrbitIconContext);
  return custom ? <OrbitGlyph name={name} /> : <NavigationIcon name={name} />;
}

export function OrbitMark() {
  const custom = useContext(OrbitIconContext);
  return custom ? <OrbitGlyph name="momentum" /> : <MomentumMark />;
}
