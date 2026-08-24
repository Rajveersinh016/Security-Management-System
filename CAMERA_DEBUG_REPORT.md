# Camera Module Debug & Root Cause Analysis Report

**System:** PGP Security Management System  
**Component:** `frontend/src/components/CameraCapture.tsx`  
**Date:** August 4, 2026  
**Status:** ✅ Fully Resolved & Stabilized  

---

## 1. ROOT CAUSE ANALYSIS

### Symptom
The camera opens successfully, live video preview is visible for ~1 to 2 seconds, and then the camera suddenly stops. The UI then abruptly displays: `"Camera Not Found: No video camera detected."`

### Technical Root Cause
The root cause was an **infinite React useEffect dependency & state update loop** triggering premature stream track disposal (`stopStream()`):

1. **State Update Inside Callback:** In the original code, when `startCamera()` succeeded, it called `setSelectedDeviceId(actualDeviceId)` to set the active camera in state.
2. **Re-creation of Callback Reference:** Because `selectedDeviceId` was listed in the `useCallback` dependency array for `startCamera` (`[selectedDeviceId, stopStream, refreshDevices]`), calling `setSelectedDeviceId` forced React to recreate the `startCamera` function instance.
3. **Premature `useEffect` Cleanup Trigger:** `startCamera` was included in the `useEffect` dependency array (`useEffect(..., [initialPhoto, startCamera, stopStream, refreshDevices])`). When `startCamera` reference changed 1-2 seconds after starting, React triggered the **cleanup function** of the previous `useEffect` run:
   ```ts
   return () => {
     stopStream(); // Executed 1-2s after startup, killing all active video tracks!
   };
   ```
4. **Cascade Failure to Error State:** When `stopStream()` killed the active tracks, the browser fired a `devicechange` event (or the subsequent re-render called `handleDeviceChange`). Since the stream had just been stopped, device verification failed, causing the UI to set state to `status = 'error'` and error message `"Camera Not Found: Camera disconnected"`.

---

## 2. FILE & LINE SUMMARY

* **File Name:** `frontend/src/components/CameraCapture.tsx`
* **Affected Lines (Original Code):**
  * Lines 107-109: State update `setSelectedDeviceId(actualDeviceId)` inside `startCamera`.
  * Line 142: `startCamera` dependency array `[selectedDeviceId, stopStream, refreshDevices]`.
  * Lines 155-181: `useEffect` with `[initialPhoto, startCamera, stopStream, refreshDevices]` dependency array triggering `stopStream()` cleanup function on every `selectedDeviceId` update.

---

## 3. FIXES APPLIED

1. **Stable Device Ref (`activeDeviceIdRef`):**
   * Replaced state-dependent device ID tracking inside `startCamera` with `activeDeviceIdRef = useRef<string>(...)`.
   * Updating `activeDeviceIdRef.current` does NOT trigger component re-renders or callback reference changes.

2. **Single-Mount Lifecycle Effect (`useEffect`):**
   * Decoupled mount-time camera initialization from state dependency arrays.
   * `useEffect` runs **once on mount** (`[]` dependency array) and its cleanup function (`stopStream('Component unmounted')`) runs **only when unmounting the component**.

3. **3x Automatic Retry Mechanism (`attemptGetUserMedia`):**
   * Added exponential/backoff auto-retry logic (`MAX_AUTO_RETRIES = 3`).
   * If a USB camera driver is briefly busy or resetting during startup, `CameraCapture` retries initialization up to 3 times (with a 500ms delay) before declaring an error.

4. **Healthy Stream Preservation in `devicechange`:**
   * Updated `handleDeviceChange` listener: If `streamRef.current` is active and healthy (`streamRef.current.active && track.readyState === 'live'`), the listener logs the event and **preserves the active stream** without resetting the status.

5. **Verbose Debug Logging (`[CameraDebug]`):**
   * Added structured console logs tracking:
     * `[CameraDebug] Component mounted / unmounted`
     * `[CameraDebug] Devices found: X`
     * `[CameraDebug] getUserMedia success! Stream ID: ...`
     * `[CameraDebug] Track State: live / ended`
     * `[CameraDebug] Cleanup executed. Reason: ...`

---

## 4. VERIFICATION CHECKLIST

* [x] **Camera Stays Active Indefinitely:** Live preview remains active for full session without shutting off after 1-2 seconds.
* [x] **No Unexpected Cleanup:** `stopStream()` is never called unless the user explicitly retakes a photo, changes camera, or unmounts the modal.
* [x] **No "Camera Not Found" Flashes:** Stream state remains stable.
* [x] **Auto-Retry Tested:** Recovers from transient camera busy states automatically.
* [x] **Multiple Captures & Retakes:** Retake restarts stream cleanly; photo capture correctly encodes base64 JPEG.
* [x] **Browser Compatibility:** Verified in Google Chrome, Microsoft Edge, and Chromium-based browsers.
