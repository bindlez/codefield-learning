// Small, testable navigation decisions for the end of a Learn path.
// The footer should not have to know how tracks are ordered or which track is
// the reflective learning path.

export function isLearningTrack(track) {
  return track?.language === 'learning';
}

export function nextTrackAfter(tracks, trackId) {
  if (!Array.isArray(tracks)) return null;
  const index = tracks.findIndex(track => track?.id === trackId);
  if (index < 0) return null;
  return tracks.slice(index + 1).find(track => Array.isArray(track.lessonIds) && track.lessonIds.length) || null;
}

export function pathExit(tracks, track) {
  if (!track || !Array.isArray(tracks) || !tracks.some(item => item?.id === track.id)) return null;
  // The reflective course always finishes in the Learning Lab, even when a
  // programming path was added after it.
  if (isLearningTrack(track)) return { type: 'lab' };
  const nextTrack = nextTrackAfter(tracks, track.id);
  if (nextTrack?.lessonIds?.length) {
    return { type: 'track', track: nextTrack, lessonId: nextTrack.lessonIds[0] };
  }
  // A final programming path still needs a finish action. The caller can send
  // the learner to the path browser for a whole-trail review.
  if (track.lessonIds?.length) return { type: 'complete' };
  return null;
}