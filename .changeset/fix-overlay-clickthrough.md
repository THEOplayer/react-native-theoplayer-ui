---
'@theoplayer/react-native-ui': patch
---

Fixed clicks on elements drawn by the player, such as THEOads overlay clickthroughs, being blocked by the UI. With `react-native-theoplayer` 11.11.0 or later, which dispatches `PlayerEventType.VIEW_TAP`, taps on the video now reach the player, and the UI shows and hides its controls on that event instead of catching the taps itself.
