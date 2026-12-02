import { useEffect } from 'react';
import { PlayerEventType, type THEOplayer } from 'react-native-theoplayer';

const VIEW_TAP = (PlayerEventType as Record<string, string>).VIEW_TAP as PlayerEventType | undefined;

/**
 * Calls `onTap` whenever the user taps or clicks the player view itself, as opposed to a UI component on top of it.
 *
 * @param player the player whose view is observed.
 * @param onTap called on every tap on the player view.
 * @returns whether taps are observed, which requires a `react-native-theoplayer` version that dispatches
 * `PlayerEventType.VIEW_TAP`.
 *
 * @remarks Support is detected from the JavaScript `PlayerEventType` enum, so the native player is assumed to match the
 * installed `react-native-theoplayer` version. A JavaScript bundle newer than the native binary, for example after an
 * over-the-air update, is not supported: taps would be let through but never reported. tvOS dispatches no taps; the UI
 * is driven by remote events there.
 */
export function usePlayerViewTap(player: THEOplayer, onTap: () => void): boolean {
  useEffect(() => {
    if (VIEW_TAP === undefined) {
      return;
    }
    player.addEventListener(VIEW_TAP, onTap);
    return () => player.removeEventListener(VIEW_TAP, onTap);
  }, [player, onTap]);
  return VIEW_TAP !== undefined;
}
