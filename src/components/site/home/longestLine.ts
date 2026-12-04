/** Character count of the longest manual line of a headline (lines are separated by "\n"). */
export function longestLine(text: string): number {
  return Math.max(...text.split('\n').map((line) => line.trim().length), 1);
}
