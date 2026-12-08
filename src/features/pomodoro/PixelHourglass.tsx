const rows = [29, 29, 27, 27, 25, 25, 23, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];
const grains = rows.reduce((sum, row) => sum + row, 0);

function sandPixels(count: number, top: boolean) {
  let left = count;
  const order = rows.map((_, row) => row);
  if (top) order.reverse();
  return order.flatMap(row => {
    const width = Math.min(left, rows[row]);
    left -= width;
    return Array.from({ length: width }, (_, x) => ({
      x: 48 - (width - 1) + x * 2, y: top ? 23 + row * 2 : 121 - row * 2,
    }));
  });
}

export function HourglassIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M5 3h14M5 21h14M7 4v4h2v2h2v4H9v2H7v4M17 4v4h-2v2h-2v4h2v2h2v4" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10 17h4v2h-4z" fill="currentColor" />
  </svg>;
}

export default function PixelHourglass({ progress, running }: { progress: number; running: boolean }) {
  const count = Math.round(grains * progress);
  return <svg className="pomodoro-hourglass" viewBox="0 0 96 144" shapeRendering="crispEdges" aria-hidden="true">
    <path className="pomodoro-glass" d="M14 16H82V28H80V36H76V42H71V48H65V53H59V58H54V63H51V81H54V86H59V91H65V96H71V102H76V108H80V116H82V128H14V116H16V108H20V102H25V96H31V91H37V86H42V81H45V63H42V58H37V53H31V48H25V42H20V36H16V28H14Z" />
    <path className="pomodoro-glass-shadow" d="M77 19H81V28H79V36H75V42H70V48H64V53H58V58H53V63H50V80H53V86H58V91H64V96H70V102H75V108H79V116H81V126H75V117H73V111H70V105H65V99H60V94H55V89H51V83H49V60H52V55H56V50H62V45H68V39H72V33H75V26H77Z" />
    <path className="pomodoro-glass-reflection" d="M17 20H20V31H22V37H26V42H29V45H26V43H23V39H20V34H18V28H17ZM17 122H20V113H22V107H26V102H29V99H26V101H23V105H20V110H18V116H17Z" />
    <path className="pomodoro-glass-glint" d="M21 23H23V31H21ZM24 34H26V38H24ZM30 43H33V45H30ZM21 113H23V121H21ZM24 106H26V110H24ZM30 99H33V101H30Z" />
    <path className="pomodoro-cap-shadow" d="M8 10H12V7H84V10H88V18H83V21H13V18H8ZM8 126H13V123H83V126H88V134H84V137H12V134H8Z" />
    <path className="pomodoro-glass-cap" d="M9 10H13V7H83V10H87V15H9ZM9 129H87V134H83V137H13V134H9Z" />
    <path className="pomodoro-cap-highlight" d="M14 8H82V9H14ZM14 135H82V136H14ZM11 11H29V12H11ZM11 132H29V133H11Z" />
    <path className="pomodoro-cap-inset" d="M14 17H82V19H14ZM14 125H82V127H14ZM16 13H21V14H16ZM75 13H80V14H75ZM16 130H21V131H16ZM75 130H80V131H75Z" />
    <path className="pomodoro-cap-accent" d="M44 11H52V13H44ZM44 131H52V133H44Z" />
    {[...sandPixels(grains - count, true), ...sandPixels(count, false)].map(({ x, y }, index) =>
      <rect key={`${x}:${y}`} className="pomodoro-grain" x={x} y={y} width="1" height="1" opacity={[.95, .8, .62, .9, .72][(x * 3 + y + index) % 5]} />)}
    {running && <g className="pomodoro-stream" style={{ "--pomo-drop": `${Math.max(24, 58 - 34 * progress)}px` } as React.CSSProperties}>
      {[0, 1, 2, 3, 4, 5, 6].map(index => <rect key={index} x={48 + (index % 3) - 1} y="60" width="1" height={index % 3 === 0 ? 2 : 1}
        style={{ animationDelay: `${index * -.116}s` }} />)}
    </g>}
  </svg>;
}
