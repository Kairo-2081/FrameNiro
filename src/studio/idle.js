/** The longest idle time that still comes before the screen goes dark. */
export function idleBefore(minutes, screenOff, choices) { const fit = choices.filter((m) => m <= minutes && (!screenOff || m < screenOff)); return fit.length ? Math.max(...fit) : Math.min(...choices); }
