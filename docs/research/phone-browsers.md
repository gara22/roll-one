# Phone browsers: two-thumb holds, sharing pictures, sound

Research for [issue 3](https://github.com/gara22/roll-one/issues/3), December 2026. Based on specifications, documentation and browser source code. **Nothing here was tried on a real phone**; see [Test on real phones](#test-on-real-phones).

## Practical answers

1. **Two holds: yes.** Use pointer events and track each finger by `pointerId`. Turn off browser gestures with CSS on the whole game surface, and treat a cancelled pointer as a release.
2. **Sharing a picture: yes on iOS Safari and Android Chrome.** Make the PNG first, then call `navigator.share({ files: [png] })` straight from a tap. Where that is missing, offer Download and, where supported, Copy image.
3. **Sound: only after a tap.** Unlock audio on an early tap such as choosing a Place. On iPhones, Web Audio is silent when the phone is on silent unless the page asks otherwise. The game must make sense muted.
4. **In-app browsers: holds should work the same, but sharing may not.** A plain Android WebView has no share support. Always feature-detect, and end with a visible picture plus an "open in your browser" hint.

## 1. Holding two buttons

**What the platform promises**

- Every finger on the screen has its own `pointerId`, unique among active pointers. Only the first is `isPrimary`, so do not filter on `isPrimary` ([Pointer Events][pe]).
- Touch pointers should be captured automatically by the element they started on, so a thumb that slides off the button still reports to it ([Pointer Events, implicit capture][pe]). Calling `setPointerCapture()` as well also covers the mouse. Both browsers support it ([compat data][bcd-el]).
- The browser sends `pointercancel` and stops the stream when it takes a touch over for scrolling or zooming, or opens a menu or dialog. It may also do so on rotation, suspected palm contact or too many fingers ([Pointer Events][pe]). Switching apps can cause it too ([MDN][pcancel]).

**What stops interference**

| Problem | Measure | Notes |
| --- | --- | --- |
| Scroll, pinch, double-tap zoom | `touch-action: none` | Supported by both ([compat][bcd-ta]). Must be set before the touch starts ([MDN][ta]). Zooming depends on every ancestor and scrolling on those up to the scroll container ([spec][pe]), so set it on the whole game surface, not only the buttons. |
| Text selection | `-webkit-user-select: none; user-select: none` | The unprefixed form only arrived in Safari 27.3, so keep the prefix ([compat][bcd-us]). |
| iOS long-press callout | `-webkit-touch-callout: none` | iOS only, non-standard ([MDN][callout], [compat][bcd-co]). |
| Android long-press menu | `preventDefault()` on `contextmenu` | iOS Safari does not fire this event ([compat][bcd-el]). |
| Anything left over | `touchstart` listener with `{ passive: false }` that calls `preventDefault()` | Listeners on window, document or body are passive by default, so say `false` explicitly ([MDN][ael]). That this suppresses the iOS magnifier is **unverified**. |

`user-scalable=no` is not enough: iOS ignores it by default ([MDN][viewport]). Use plain elements with drawn or CSS-background art for the buttons, not links or `<img>`, so there is less to long-press (design inference).

**Known iOS weak spot (lead only).** WebKit bugs [231161](https://bugs.webkit.org/show_bug.cgi?id=231161) and [296492](https://bugs.webkit.org/show_bug.cgi?id=296492) appear to report the magnifier showing on a tap-then-hold even with the CSS above. An [Apple forum thread](https://developer.apple.com/forums/thread/808606) says `-webkit-touch-callout` is unreliable on iOS 26.1. Only search summaries of these could be read, so their current status is unverified. Repeated tap-then-hold is exactly how these buttons will be used, so test it first.

**Suggested shape**

```css
.game, .game * {
  touch-action: none;
  -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none;
}
```

```js
function holdButton(el, setHeld) {
  const pointers = new Set();
  const release = (e) => {
    pointers.delete(e.pointerId);
    setHeld(pointers.size > 0);
  };
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    pointers.add(e.pointerId);
    setHeld(true);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    el.addEventListener(type, release);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  const releaseAll = () => { pointers.clear(); setHeld(false); };
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll(); });
}
```

This is untested. Smoke and drink each get their own instance, so neither blocks the other. A mouse is a single pointer, so computers need two keys to do both at once.

## 2. Sharing the picture

**Support for `navigator.share` with files** ([compat data][bcd-nav])

| Browser | Files |
| --- | --- |
| iOS Safari | 14+ |
| Android Chrome | 76+ |
| Chrome on computers | 89+ on Windows and ChromeOS, 128+ elsewhere |
| Edge | 81+ on Windows, 93+ elsewhere |
| Safari on Mac | 14+ |
| Firefox on computers | No |
| Android WebView | No |

**Rules**

- It needs a recent user action, and each call uses that action up ([Web Share][ws], [WebKit source][wk-nav]). So one tap gives one share.
- That window is expected to last at most a few seconds ([HTML][html]). Build the PNG when the Verdict appears, not after the Share tap.
- For touch, the qualifying event is the finger lifting (`pointerup` or `touchend`), not `pointerdown` ([HTML][html]). Use a normal `click` handler.
- PNG is a usually shareable type ([MDN][share]). Check with `navigator.canShare({ files })`.
- `canShare` is not a guarantee. WebKit's version accepts any non-empty file list without checking its type ([source][wk-nav]).
- Closing the share sheet rejects with `AbortError`; treat it as normal. Handle `NotAllowedError` and others by showing the fallback ([MDN][share]).
- Share the image alone at first. [WebKit bug 251500](https://bugs.webkit.org/show_bug.cgi?id=251500) is titled "Navigator.share not capable of sharing image AND text"; its current status is unverified. Drawing the game's address into the picture avoids the problem.
- In an iframe, sharing needs a `web-share` permission from the host page ([Web Share][ws]). Host the game as a top-level page.
- Secure (HTTPS) pages only ([Web Share][ws]).

**Fallback order**

1. `navigator.share` with the file, if `canShare` says yes.
2. **Download:** a link with `download` and a `blob:` URL ([MDN][a]). Supported in iOS Safari 13+ and Chrome ([compat][bcd-a]).
3. **Copy image:** `navigator.clipboard.write()` with a PNG, called from a tap. Chrome 76+, Safari 13.1+, Firefox 127+ ([compat][bcd-clip]). Handy for pasting into a desktop chat.
4. **Show the picture as a real `<img>`** to long-press or right-click and save. Put it outside the `.game` rules above, which would block the menu.

On computers, consider showing Download and Copy even where sharing exists (design suggestion).

## 3. Sound

- An `AudioContext` may be refused permission to start until the user has interacted with the page ([Web Audio][wa]). Create or `resume()` it inside a user gesture ([MDN][wabp]).
- WebKit is stricter: it checks for a gesture at the moment of the start or resume call ([source][wk-ac]). Call `resume()` directly in the handler, before any `await`.
- **A touch `pointerdown` does not count as activation; lifting the finger does** ([HTML][html]). If the first touch were a hold on Smoke, sound might not start until release. Unlock on an earlier tap, such as choosing a Place.
- Audio can be interrupted, for example by a call, giving the state `interrupted` ([MDN][acstate]). Check the state on later taps and on returning to the page, and `resume()` if it is not `running`.
- **iPhone silent mode:** WebKit puts Web Audio in the "ambient" category and `<audio>`/`<video>` in the playback category ([source][wk-sess]). WebKit bug [237322](https://bugs.webkit.org/show_bug.cgi?id=237322) reports Web Audio muted by silent mode (search summary only).
- Safari 16.4+ has `navigator.audioSession.type` ([compat][bcd-as]). Setting `"playback"` should make sound ignore silent mode (from a search summary of bug 237322; **unverified on a device**), but it also pauses other audio such as the player's music ([MDN][asession]).

**Recommendation:** use Web Audio, leave the default category so silent mode is respected and music keeps playing, include a mute button, and never rely on sound for information.

## 4. In-app browsers

What matters is which kind of browser the chat app opens:

| Kind | Effect |
| --- | --- |
| Phone's own browser | As above. |
| Android Custom Tab | Runs in the user's browser and shares its state ([Chromium][ct]), so it should behave like Chrome when Chrome is the browser. |
| Android WebView | Touch features match Chrome ([compat][bcd-ta]). **No `navigator.share` or `canShare`** ([compat][bcd-nav]). Media needs a gesture by default, which the app can change ([Android source][aosp]). |
| iOS embedded web view (WKWebView) | The compat data lists the same share support as Safari ([compat][bcd-nav]), and WebKit enables file sharing by default on iOS, though the app can turn Web Share off ([source][wk-prefs]). |
| iOS SFSafariViewController | Expected to match Safari; **unverified**, Apple's page could not be read. |

**Specific chat apps**

- **Telegram, Android (source read):** can open links in its own WebView or externally, depending on settings ([source][tg-browser]). In its own browser it injects a replacement `navigator.share` that handles one file, and a `canShare` that always says yes ([source][tg-share]). So detection should still lead to a working share.
- **Telegram, iOS (source read):** its built-in browser is a WKWebView and does not require a gesture for media ([source][tg-ios]).
- **WhatsApp:** closed source. Press reports from October 2026 say an optional in-app browser for all chat links is in development on iPhone ([9to5Mac](https://9to5mac.com/2026/10/19/whatsapp-may-soon-let-iphone-users-open-any-link-in-an-in-app-browser/), search summary only). Its present behaviour is **unverified**.
- **Messenger, Instagram and others:** **unverified**. No primary source was found.

Other **unverified** risks in embedded browsers: downloads and image saving depend on the host app; swipe-to-close may compete with vertical drags; and toolbars leave less room for buttons.

**Recommendation:** do not detect apps by name. Detect features, keep the long-press picture as the last resort, and add an "Open in your browser for sharing" hint when `canShare` is missing on a phone.

## Test on real phones

On one iPhone and one Android phone, in the main browser and by tapping a link in the group's actual chat app:

1. Hold both buttons for 30 seconds; release and re-press each while the other stays held.
2. Tap then hold quickly, repeatedly, on each button. Look for the iOS magnifier, selection or a menu.
3. Slide a thumb off a held button; pinch with both thumbs; hold near the screen edges, where system gestures live.
4. Rotate, lock the phone or take a call mid-hold. No button may stay stuck.
5. Share the PNG into the chat; cancel once, then share again. Try Download and long-press save.
6. Check sound on the first tap, in silent mode, with music playing, and after returning from another app.

## Source notes

MDN, compat data and WebKit links are pinned to the commits current when this was written. Other links follow their main branches and may change. WebKit Bugzilla and its mailing list were not reachable, so bug details come only from search summaries. WebKit's main branch can be ahead of shipping Safari.

[pe]: https://github.com/w3c/pointerevents/blob/gh-pages/index.html
[ws]: https://github.com/w3c/web-share/blob/main/index.html
[wa]: https://github.com/WebAudio/web-audio-api/blob/main/index.bs
[html]: https://html.spec.whatwg.org/multipage/interaction.html#tracking-user-activation
[pcancel]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/element/pointercancel_event/index.md
[ta]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/css/reference/properties/touch-action/index.md
[callout]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/css/reference/properties/-webkit-touch-callout/index.md
[ael]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/eventtarget/addeventlistener/index.md
[viewport]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/elements/meta/name/viewport/index.md
[share]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/navigator/share/index.md
[a]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/elements/a/index.md
[wabp]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/web_audio_api/best_practices/index.md
[acstate]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/baseaudiocontext/state/index.md
[asession]: https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/audiosession/type/index.md
[bcd-el]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/api/Element.json
[bcd-ta]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/css/properties/touch-action.json
[bcd-us]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/css/properties/user-select.json
[bcd-co]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/css/properties/-webkit-touch-callout.json
[bcd-nav]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/api/Navigator.json
[bcd-as]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/api/Navigator.json
[bcd-a]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/html/elements/a.json
[bcd-clip]: https://github.com/mdn/browser-compat-data/blob/7944de4fe6bee415fe9a593b2dc58428181bc292/api/Clipboard.json
[wk-nav]: https://github.com/WebKit/WebKit/blob/d8e21fca1191590f19ad135448892b63e175a221/Source/WebCore/page/Navigator.cpp
[wk-ac]: https://github.com/WebKit/WebKit/blob/d8e21fca1191590f19ad135448892b63e175a221/Source/WebCore/Modules/webaudio/AudioContext.cpp
[wk-sess]: https://github.com/WebKit/WebKit/blob/d8e21fca1191590f19ad135448892b63e175a221/Source/WebCore/platform/audio/cocoa/MediaSessionManagerCocoa.mm
[wk-prefs]: https://github.com/WebKit/WebKit/blob/d8e21fca1191590f19ad135448892b63e175a221/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml
[ct]: https://github.com/chromium/chromium/blob/main/docs/security/custom-tabs-faq.md
[aosp]: https://github.com/aosp-mirror/platform_frameworks_base/blob/master/core/java/android/webkit/WebSettings.java
[tg-browser]: https://github.com/DrKLO/Telegram/blob/master/TMessagesProj/src/main/java/org/telegram/messenger/browser/Browser.java
[tg-share]: https://github.com/DrKLO/Telegram/blob/master/TMessagesProj/src/main/res/raw/webview_share.js
[tg-ios]: https://github.com/TelegramMessenger/Telegram-iOS/blob/master/submodules/BrowserUI/Sources/BrowserWebContent.swift
