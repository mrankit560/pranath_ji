/**
 * Extracts an 11-character YouTube video ID from standard watch, youtu.be,
 * embed, shorts, or live URLs; returns trimmed input if already an ID.
 */
export function extractYouTubeId(input: string): string {
  const clean = input.trim();
  const match = clean.match(
    /^.*(?:youtu\.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|&v=)([^#&?]{11}).*/
  );
  return match?.[1] || clean;
}
