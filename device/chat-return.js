const navigationFields = [
  'worldIndex', 'libraryView', 'collectionOrigin', 'chatIntent',
  'playingCollectionId', 'playingAlbum', 'playerOrigin', 'albumTracks',
  'voiceAlbum', 'voiceTracks',
];

const navigationFrom = (state) => Object.fromEntries(navigationFields.map((field) => [field, state[field]]));

export function captureChatReturn(state, { mode = state.mode, scrollTop = 0 } = {}) {
  // A new question within chat retains its return point; a player interruption captures that player.
  if (mode === 'chat') return null;
  return structuredClone({
    mode, scrollTop, ...navigationFrom(state), player: state.players?.[mode] ?? null,
    // Nested playback and camera questions must retain the earlier conversation's return point.
    ...(['story', 'camera'].includes(mode) ? { conversation: { origin: state.chatOrigin, snapshot: state.chatReturn } } : {}),
  });
}

export function restoreChatReturn(state, snapshot) {
  if (!snapshot) return {};
  const saved = structuredClone(snapshot);
  // Voice playback has its own state; only the interrupted player belongs to this return point.
  return {
    mode: saved.mode,
    ...navigationFrom(saved),
    players: { ...state.players, ...(saved.player ? { [saved.mode]: saved.player } : {}) },
    ...(saved.conversation ? { chatOrigin: saved.conversation.origin, chatReturn: saved.conversation.snapshot } : {}),
  };
}
