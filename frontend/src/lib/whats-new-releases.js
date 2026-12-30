// The highlights shown in the in-app What's New sheet, newest first. Pure data so
// scripts/ci/release-check.mjs can verify a tagged release without loading the browser modules.
// Each key must exist in both NOTES.en and NOTES.ru, and its texts must also occur in the
// matching language block of the release notes in CHANGELOG.md.
export const RELEASES = {
  '1.4.20': ['numberWheel', 'setShape', 'newTools', 'upstreamTen', 'localizedNames'],
  '1.4.19': ['whatsNewRestored', 'historyFilters', 'formattedNotes', 'caloriesReport', 'updaterResume'],
  '1.4.18': ['historyFilters', 'formattedNotes', 'caloriesReport', 'warmupRest', 'updaterResume'],
  '1.4.14': ['release'],
  '1.4.13': ['bandsRir', 'stretchPresets', 'planGroups', 'i18nFinish'],
  '1.4.12': ['challenges', 'rir', 'health', 'russian'],
  '1.4.8.1': ['updates', 'fourNumber'],
  '1.4.8': ['coachRetry', 'iphonePhotos', 'assisted', 'textWorkout'],
  '1.4.7': ['programmes', 'circuits', 'widget', 'recent'],
}
