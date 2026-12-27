/** The share of processor time spent working between two readings of os.cpus(). */
export function cpuUse(before, after) { const sum = (l) => l.reduce((t, c) => { const v = Object.values(c.times).reduce((a, b) => a + b, 0); return [t[0] + v, t[1] + c.times.idle]; }, [0, 0]), [a, ai] = sum(before), [b, bi] = sum(after); return b > a ? Math.round(100 * (1 - (bi - ai) / (b - a))) : 0; }
