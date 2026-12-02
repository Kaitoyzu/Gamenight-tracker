/** Placeholder slot. Later: Spotify "currently playing" (OAuth PKCE, polled). See docs/future-functionality.md. */
export function NowPlayingStrip() {
  return (
    <div className="mt-9 flex items-center gap-4 rounded-2xl border-[3px] border-dashed border-brown px-6 py-4 text-[19px]">
      <span className="text-[26px] text-brown">♪</span>
      <b>Now playing</b>
      <span className="opacity-75">Spotify connection coming later</span>
    </div>
  );
}
