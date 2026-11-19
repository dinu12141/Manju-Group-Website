import { useState, useEffect, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";

/**
 * /track/:token — Sales Officer Check-in Page
 *
 * When a sales officer opens this link (sent via WhatsApp), the page:
 * 1. Validates the token
 * 2. Requests GPS permission
 * 3. Submits the initial location (check-in)
 * 4. Optionally streams live location updates every 5 seconds
 */

type PageState =
  | "loading"
  | "invalid"
  | "ready"
  | "requesting-gps"
  | "gps-denied"
  | "gps-error"
  | "submitting"
  | "checked-in"
  | "live-tracking";

export default function TrackCheckin({
  params,
}: {
  params: { token: string };
}) {
  const { token } = params;
  const [state, setState] = useState<PageState>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [coords, setCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [liveEnabled, setLiveEnabled] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Token info query
  const tokenQuery = trpc.tracking.getTokenInfo.useQuery(
    { token },
    { retry: 1 }
  );

  // Mutations
  const submitMutation = trpc.tracking.submitLocation.useMutation();
  const liveUpdateMutation = trpc.tracking.updateLiveLocation.useMutation();
  const stopTrackingMutation = trpc.tracking.stopTracking.useMutation();

  // Start live tracking (continuous GPS watchPosition)
  const startLiveTracking = useCallback(() => {
    if (!navigator.geolocation) return;

    setLiveEnabled(true);
    setState("live-tracking");

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, speed, heading } =
          position.coords;
        setCoords({ lat: latitude, lng: longitude, accuracy });
        setLastUpdate(new Date());

        liveUpdateMutation.mutate({
          token,
          latitude,
          longitude,
          accuracy: accuracy ?? null,
          speed: speed ?? null,
          heading: heading ?? null,
        });
      },
      () => {
        // Silently handle temporary GPS glitch
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
      }
    );
  }, [token, liveUpdateMutation]);

  // Request GPS and submit check-in
  const handleCheckin = useCallback(() => {
    if (!navigator.geolocation) {
      setState("gps-error");
      setErrorMsg("Your browser does not support GPS location");
      return;
    }

    setState("requesting-gps");
    setErrorMsg("");

    const fetchPosition = (highAccuracy: boolean) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy, speed, heading } =
            position.coords;
          setCoords({ lat: latitude, lng: longitude, accuracy });
          setState("submitting");

          submitMutation.mutate(
            {
              token,
              latitude,
              longitude,
              accuracy: accuracy ?? null,
              speed: speed ?? null,
              heading: heading ?? null,
            },
            {
              onSuccess: () => {
                // Immediately start live tracking so officer location is continuously updated
                startLiveTracking();
              },
              onError: (err: { message?: string }) => {
                setState("gps-error");
                setErrorMsg(err.message || "Failed to submit location to server");
              },
            }
          );
        },
        (err) => {
          // If high accuracy timed out or failed indoors, fallback immediately to standard cell/Wi-Fi accuracy
          if (highAccuracy && (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE)) {
            fetchPosition(false);
            return;
          }

          if (err.code === err.PERMISSION_DENIED) {
            setState("gps-denied");
          } else {
            setState("gps-error");
            setErrorMsg(
              err.code === err.POSITION_UNAVAILABLE
                ? "GPS signal unavailable. Please ensure GPS/Location is enabled on your device."
                : err.code === err.TIMEOUT
                  ? "GPS request timed out. Please tap retry."
                  : "Unable to retrieve location"
            );
          }
        },
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 8000 : 15000,
          maximumAge: 30000,
        }
      );
    };

    fetchPosition(true);
  }, [token, submitMutation, startLiveTracking]);

    // Check token validity and automatically prompt for GPS location
  const hasAutoPromptedRef = useRef(false);
  useEffect(() => {
    if (tokenQuery.isSuccess) {
      if (tokenQuery.data.valid) {
        setState("ready");
        if (!hasAutoPromptedRef.current) {
          hasAutoPromptedRef.current = true;
          // Trigger browser location prompt immediately!
          handleCheckin();
        }
      } else {
        setState("invalid");
        setErrorMsg(tokenQuery.data.reason || "Invalid or expired link");
      }
    }
    if (tokenQuery.isError) {
      setState("invalid");
      setErrorMsg("Unable to verify tracking link");
    }
  }, [tokenQuery.isSuccess, tokenQuery.isError, tokenQuery.data, handleCheckin]);



  // Stop live tracking
  const stopLive = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setLiveEnabled(false);
    setState("checked-in");
    stopTrackingMutation.mutate({ token });
  }, [token, stopTrackingMutation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const officerName = tokenQuery.data?.valid ? tokenQuery.data.officerName : "";
  const purpose = tokenQuery.data?.valid ? tokenQuery.data.purpose : "";

  return (
    <div style={styles.container}>
      {/* Background gradient */}
      <div style={styles.bgGradient} />

      <div style={styles.card}>
        {/* Logo / Brand */}
        <div style={styles.logoSection}>
          <div style={styles.logoCircle}>
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <h1 style={styles.brandTitle}>Manju Group</h1>
          <p style={styles.brandSub}>Field Sales Check-in</p>
        </div>

        {/* Loading state */}
        {state === "loading" && (
          <div style={styles.stateBox}>
            <div style={styles.spinner} />
            <p style={styles.stateText}>Verifying link...</p>
          </div>
        )}

        {/* Invalid token */}
        {state === "invalid" && (
          <div style={styles.stateBox}>
            <div style={{ ...styles.iconCircle, backgroundColor: "#FEE2E2" }}>
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#DC2626"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M15 9l-6 6M9 9l6 6" />
              </svg>
            </div>
            <h2 style={styles.stateTitle}>Link Invalid</h2>
            <p style={styles.stateText}>{errorMsg}</p>
          </div>
        )}

        {/* Ready to check in */}
        {state === "ready" && (
          <div style={styles.stateBox}>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Officer</span>
              <span style={styles.infoValue}>{officerName}</span>
            </div>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Purpose</span>
              <span style={styles.infoValue}>{purpose}</span>
            </div>
            <button
              style={{
                ...styles.primaryBtn,
                padding: "16px 24px",
                fontSize: 16,
                fontWeight: 700,
                boxShadow: "0 4px 14px rgba(0, 82, 180, 0.4)",
              }}
              onClick={handleCheckin}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                style={{ marginRight: 8 }}
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              📍 Allow Location (ස්ථානය ලබා දෙන්න)
            </button>
            <p style={styles.hintText}>
              තිරයෙන් අහන විට <strong>"Allow"</strong> හෝ <strong>"Share Location"</strong> click කරන්න.
            </p>
          </div>
        )}

        {/* Requesting GPS */}
        {state === "requesting-gps" && (
          <div style={styles.stateBox}>
            <div style={styles.spinner} />
            <h2 style={styles.stateTitle}>Requesting Location...</h2>
            <p style={{ ...styles.stateText, fontSize: 14, color: "#0F2D5E", fontWeight: 600 }}>
              Please tap <strong>"Allow"</strong> when prompted on your screen.<br />
              (කරුණාකර තිරයේ මතු වන පණිවිඩයේ <strong>"Allow"</strong> ලබා දෙන්න)
            </p>
            <button
              style={{
                marginTop: 16,
                padding: "8px 16px",
                backgroundColor: "#F1F5F9",
                color: "#475569",
                border: "1px solid #CBD5E1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
              onClick={() => setState("ready")}
            >
              Didn't see the prompt? Tap to try again
            </button>
          </div>
        )}

        {/* GPS denied */}
        {state === "gps-denied" && (
          <div style={styles.stateBox}>
            <div style={{ ...styles.iconCircle, backgroundColor: "#FEF3C7" }}>
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#D97706"
                strokeWidth="2"
              >
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <h2 style={styles.stateTitle}>Location Permission Denied</h2>
            <p style={styles.stateText}>
              ස්ථානය ලබා දීම අවහිර වී ඇත (Location Access Denied).
            </p>
            <div
              style={{
                backgroundColor: "#FFFBEB",
                border: "1px solid #FDE68A",
                borderRadius: 8,
                padding: "10px 14px",
                margin: "10px 0",
                fontSize: 12,
                color: "#92400E",
                textAlign: "left",
                lineHeight: 1.6,
              }}
            >
              <p style={{ margin: "0 0 6px 0", fontWeight: 700 }}>⚙️ Allow කරන්නේ මෙහෙමයි:</p>
              <p style={{ margin: "0 0 4px 0" }}>• <strong>iPhone:</strong> Safari address bar එකේ වම්පැත්තේ ඇති <strong>"aA"</strong> හෝ icon එක ඔබා <strong>Website Settings ➔ Location ➔ Allow</strong> දෙන්න.</p>
              <p style={{ margin: 0 }}>• <strong>Android:</strong> Chrome උඩ ඇති 🔒 lock icon එක ඔබා <strong>Permissions ➔ Location ➔ Allow</strong> දෙන්න.</p>
            </div>
            <button
              style={{ ...styles.primaryBtn, backgroundColor: "#D97706" }}
              onClick={handleCheckin}
            >
              🔄 Try Again (නැවත උත්සාහ කරන්න)
            </button>
          </div>
        )}

        {/* GPS error */}
        {state === "gps-error" && (
          <div style={styles.stateBox}>
            <div style={{ ...styles.iconCircle, backgroundColor: "#FEE2E2" }}>
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#DC2626"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h2 style={styles.stateTitle}>Location Error</h2>
            <p style={styles.stateText}>{errorMsg}</p>
            <button style={styles.primaryBtn} onClick={handleCheckin}>
              Retry
            </button>
          </div>
        )}

        {/* Submitting */}
        {state === "submitting" && (
          <div style={styles.stateBox}>
            <div style={styles.spinner} />
            <p style={styles.stateText}>Submitting your location...</p>
          </div>
        )}

        {/* Checked in successfully */}
        {state === "checked-in" && (
          <div style={styles.stateBox}>
            <div style={{ ...styles.iconCircle, backgroundColor: "#D1FAE5" }}>
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h2 style={{ ...styles.stateTitle, color: "#059669" }}>
              Check-in Recorded!
            </h2>
            {coords && (
              <div style={styles.coordsBox}>
                <p style={styles.coordsText}>
                  📍 {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                </p>
                <p style={styles.coordsAccuracy}>
                  Accuracy: ±{Math.round(coords.accuracy)}m
                </p>
              </div>
            )}
            <p style={styles.timeText}>
              ⏱️{" "}
              {new Date().toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </p>

            {!liveEnabled && (
              <button style={styles.liveBtn} onClick={startLiveTracking}>
                <div style={styles.liveDot} />
                Enable Live Tracking
              </button>
            )}

            {coords && (
              <a
                href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.mapsLink}
              >
                Open in Google Maps →
              </a>
            )}
          </div>
        )}

        {/* Live tracking active */}
        {state === "live-tracking" && (
          <div style={styles.stateBox}>
            <div style={styles.liveIndicator}>
              <div style={styles.livePulse} />
              <span style={styles.liveText}>LIVE TRACKING</span>
            </div>

            {coords && (
              <div style={styles.coordsBox}>
                <p style={styles.coordsText}>
                  📍 {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                </p>
                <p style={styles.coordsAccuracy}>
                  Accuracy: ±{Math.round(coords.accuracy)}m
                </p>
              </div>
            )}

            {lastUpdate && (
              <p style={styles.timeText}>
                Last update:{" "}
                {lastUpdate.toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            )}

            <div
              style={{
                backgroundColor: "#ECFDF5",
                border: "1px solid #A7F3D0",
                borderRadius: 10,
                padding: "10px 14px",
                margin: "12px 0",
                textAlign: "center",
              }}
            >
              <p style={{ margin: 0, fontSize: 13, color: "#065F46", fontWeight: 600 }}>
                ✅ ඔබගේ ස්ථානය Manju Group වෙත සාර්ථකව ලැබුණි.
              </p>
              <p style={{ margin: "4px 0 0 0", fontSize: 11, color: "#047857" }}>
                Keep this tab open while traveling to send live updates.
              </p>
            </div>

            <button style={styles.stopBtn} onClick={stopLive}>
              Stop Tracking
            </button>

            {coords && (
              <a
                href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.mapsLink}
              >
                Open in Google Maps →
              </a>
            )}
          </div>
        )}
      </div>

      <p style={styles.footer}>
        Powered by Manju Group • {new Date().getFullYear()}
      </p>
    </div>
  );
}

// ─── Inline styles (no CSS file needed, mobile-optimized) ─────────────────────
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    position: "relative",
    overflow: "hidden",
    background: "#0F172A",
  },
  bgGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background:
      "radial-gradient(ellipse at top, rgba(59,130,246,0.15) 0%, transparent 60%), radial-gradient(ellipse at bottom right, rgba(16,185,129,0.1) 0%, transparent 50%)",
    pointerEvents: "none",
  },
  card: {
    position: "relative",
    width: "100%",
    maxWidth: 420,
    background: "rgba(30, 41, 59, 0.8)",
    backdropFilter: "blur(20px)",
    borderRadius: 20,
    border: "1px solid rgba(255,255,255,0.08)",
    padding: "32px 24px",
    boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
  },
  logoSection: {
    textAlign: "center" as const,
    marginBottom: 28,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #3B82F6, #10B981)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: 700,
    color: "#F8FAFC",
    margin: "0 0 4px",
    letterSpacing: "-0.02em",
  },
  brandSub: {
    fontSize: 14,
    color: "#94A3B8",
    margin: 0,
  },
  stateBox: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 16,
  },
  spinner: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    border: "3px solid rgba(59,130,246,0.2)",
    borderTopColor: "#3B82F6",
    animation: "spin 0.8s linear infinite",
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  stateTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: "#F8FAFC",
    margin: 0,
    textAlign: "center" as const,
  },
  stateText: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center" as const,
    margin: 0,
    lineHeight: 1.5,
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    width: "100%",
    padding: "12px 16px",
    background: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.06)",
  },
  infoLabel: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: 500,
  },
  infoValue: {
    fontSize: 14,
    color: "#E2E8F0",
    fontWeight: 600,
  },
  primaryBtn: {
    width: "100%",
    padding: "14px 24px",
    background: "linear-gradient(135deg, #3B82F6, #2563EB)",
    color: "white",
    border: "none",
    borderRadius: 14,
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    transition: "transform 0.2s, box-shadow 0.2s",
    boxShadow: "0 4px 15px rgba(59,130,246,0.3)",
  },
  hintText: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center" as const,
    margin: 0,
    lineHeight: 1.5,
  },
  coordsBox: {
    width: "100%",
    padding: "14px 16px",
    background: "rgba(16, 185, 129, 0.08)",
    borderRadius: 12,
    border: "1px solid rgba(16, 185, 129, 0.15)",
    textAlign: "center" as const,
  },
  coordsText: {
    fontSize: 14,
    color: "#E2E8F0",
    margin: "0 0 4px",
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    fontWeight: 500,
  },
  coordsAccuracy: {
    fontSize: 12,
    color: "#10B981",
    margin: 0,
    fontWeight: 500,
  },
  timeText: {
    fontSize: 14,
    color: "#94A3B8",
    margin: 0,
  },
  liveBtn: {
    width: "100%",
    padding: "14px 24px",
    background: "linear-gradient(135deg, #10B981, #059669)",
    color: "white",
    border: "none",
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    boxShadow: "0 4px 15px rgba(16,185,129,0.3)",
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    backgroundColor: "white",
    animation: "pulse 1.5s ease infinite",
  },
  stopBtn: {
    width: "100%",
    padding: "14px 24px",
    background: "rgba(239, 68, 68, 0.15)",
    color: "#EF4444",
    border: "1px solid rgba(239, 68, 68, 0.3)",
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  },
  mapsLink: {
    fontSize: 13,
    color: "#3B82F6",
    textDecoration: "none",
    fontWeight: 500,
  },
  liveIndicator: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 16px",
    background: "rgba(239, 68, 68, 0.1)",
    borderRadius: 20,
    border: "1px solid rgba(239, 68, 68, 0.2)",
  },
  livePulse: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    backgroundColor: "#EF4444",
    animation: "pulse 1.5s ease infinite",
  },
  liveText: {
    fontSize: 12,
    fontWeight: 700,
    color: "#EF4444",
    letterSpacing: "0.08em",
  },
  footer: {
    marginTop: 24,
    fontSize: 12,
    color: "#475569",
  },
};

// Inject keyframe animations
if (typeof document !== "undefined") {
  const styleTag = document.createElement("style");
  styleTag.textContent = `
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.5; transform: scale(0.8); }
    }
  `;
  document.head.appendChild(styleTag);
}

