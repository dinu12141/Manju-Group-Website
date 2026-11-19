import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";

/**
 * /admin/tracking — Admin Live Tracking Dashboard
 *
 * Features:
 * - Generate tracking links for sales officers
 * - Send links via WhatsApp
 * - View live locations on an interactive map (Leaflet/OSM)
 * - View check-in history
 */

export default function AdminTracking() {
  const [activeTab, setActiveTab] = useState<
    "generate" | "live" | "history" | "tokens"
  >("generate");

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a href="/admin" style={styles.backLink}>
            ← Back to Admin
          </a>
        </div>
        <h1 style={styles.title}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ marginRight: 10 }}
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          Sales Officer Tracking
        </h1>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {(
          [
            { key: "generate", label: "Generate Link", icon: "🔗" },
            { key: "live", label: "Live Map", icon: "📡" },
            { key: "history", label: "Check-in History", icon: "📋" },
            { key: "tokens", label: "All Links", icon: "🔑" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              ...styles.tab,
              ...(activeTab === tab.key ? styles.tabActive : {}),
            }}
          >
            <span style={{ marginRight: 6 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={styles.content}>
        {activeTab === "generate" && <GenerateLinkTab />}
        {activeTab === "live" && <LiveMapTab />}
        {activeTab === "history" && <HistoryTab />}
        {activeTab === "tokens" && <TokensTab />}
      </div>
    </div>
  );
}

// ─── Generate Link Tab ──────────────────────────────────────────────────────

// Determine public base URLs for tracking links.
const CLOUDFLARE_TUNNEL_URL = "https://namely-pure-draws-claire.trycloudflare.com";
const PRODUCTION_DOMAIN = "https://manjugroup.lk";

const isLocalDev =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

function GenerateLinkTab() {
  const [officerName, setOfficerName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [expiryHours, setExpiryHours] = useState(24);
  const [genError, setGenError] = useState("");
  const [copied, setCopied] = useState(false);

  // Default to the active Cloudflare Tunnel on local dev so WhatsApp links work instantly on real phones
  const isTunnelOrigin =
    typeof window !== "undefined" &&
    window.location.hostname.includes("trycloudflare.com");

  const initialBase = isTunnelOrigin
    ? window.location.origin
    : isLocalDev
      ? CLOUDFLARE_TUNNEL_URL
      : PRODUCTION_DOMAIN;

  const [baseUrl, setBaseUrl] = useState(initialBase);
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [isCustomMode, setIsCustomMode] = useState(false);

  const [generatedLink, setGeneratedLink] = useState<{
    url: string;
    token: string;
    officerName: string;
    purpose: string;
    expiresAt: Date;
  } | null>(null);

  const createTokenMutation = trpc.tracking.createToken.useMutation();

  const handleGenerate = () => {
    if (!officerName.trim() || !purpose.trim()) {
      setGenError("Please enter both the Sales Officer Name and Visit Purpose.");
      return;
    }

    const effectiveBase = isCustomMode ? customBaseUrl.trim() : baseUrl;
    if (!effectiveBase) {
      setGenError("Please specify a valid Base URL.");
      return;
    }

    setGenError("");
    createTokenMutation.mutate(
      { officerName: officerName.trim(), purpose: purpose.trim(), expiryHours },
      {
        onSuccess: (data) => {
          const cleanBase = effectiveBase.replace(/\/+$/, "");
          const fullUrl = `${cleanBase}${data.trackingUrl}`;
          setGeneratedLink({
            url: fullUrl,
            token: data.token,
            officerName: data.officerName,
            purpose: data.purpose,
            expiresAt: data.expiresAt,
          });
        },
        onError: (err) => {
          setGenError(err.message || "Failed to generate tracking link. Please try again.");
        },
      }
    );
  };

  const sendViaWhatsApp = () => {
    if (!generatedLink) return;
    const message = `🏢 *Manju Group - Field Check-in*\n\nHi ${generatedLink.officerName},\n\nPlease click the link below to share your current location:\n\n👉 ${generatedLink.url}\n\n📝 Purpose: ${generatedLink.purpose}\n⏰ Link expires: ${new Date(generatedLink.expiresAt).toLocaleString()}\n\nPlease tap "Allow" when prompted for location access.`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank");
  };

  const copyLink = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div style={styles.tabContent}>
      {!generatedLink ? (
        <>
          <h2 style={styles.sectionTitle}>Generate Tracking Link</h2>
          <p style={styles.sectionDesc}>
            Create a unique link to send to a sales officer via WhatsApp. When
            they open it and allow location access, their GPS position will be
            recorded instantly.
          </p>

          {genError && (
            <div
              style={{
                padding: "12px 16px",
                background: "rgba(239, 68, 68, 0.15)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "#FCA5A5",
                borderRadius: 10,
                fontSize: 14,
                marginBottom: 18,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span>⚠️</span>
              <span>{genError}</span>
            </div>
          )}

          <div style={styles.formGroup}>
            <label style={styles.label}>Sales Officer Name *</label>
            <input
              type="text"
              placeholder="e.g., Kasun Perera"
              value={officerName}
              onChange={(e) => {
                setOfficerName(e.target.value);
                if (genError) setGenError("");
              }}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Visit Purpose / Reason *</label>
            <input
              type="text"
              placeholder="e.g., Client Visit - Nugegoda Branch"
              value={purpose}
              onChange={(e) => {
                setPurpose(e.target.value);
                if (genError) setGenError("");
              }}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Link Expiry</label>
            <select
              value={expiryHours}
              onChange={(e) => setExpiryHours(Number(e.target.value))}
              style={styles.input}
            >
              <option value={1}>1 Hour</option>
              <option value={4}>4 Hours</option>
              <option value={8}>8 Hours (Work Day)</option>
              <option value={24}>24 Hours (1 Day)</option>
              <option value={48}>48 Hours (2 Days)</option>
              <option value={72}>72 Hours (3 Days)</option>
            </select>
          </div>

          {/* Public Domain Selector — critical for WhatsApp links */}
          <div style={styles.formGroup}>
            <label style={styles.label}>
              🌐 Tracking Link Domain (WhatsApp Link)
            </label>
            <select
              value={isCustomMode ? "custom" : baseUrl}
              onChange={(e) => {
                if (e.target.value === "custom") {
                  setIsCustomMode(true);
                } else {
                  setIsCustomMode(false);
                  setBaseUrl(e.target.value);
                }
              }}
              style={styles.input}
            >
              <option value={CLOUDFLARE_TUNNEL_URL}>
                ⚡ Live Phone/WhatsApp Tunnel (Active Now — Works on any phone!)
              </option>
              <option value={PRODUCTION_DOMAIN}>
                🌐 manjugroup.lk (Production Domain — requires server deploy)
              </option>
              {isLocalDev && (
                <option value={window.location.origin}>
                  💻 {window.location.origin} (Localhost — This PC only)
                </option>
              )}
              <option value="custom">✏️ Enter Custom Tunnel / URL...</option>
            </select>

            {isCustomMode && (
              <input
                type="url"
                placeholder="https://your-custom-tunnel.trycloudflare.com"
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                style={{ ...styles.input, marginTop: 8 }}
              />
            )}

            <div
              style={{
                fontSize: 12,
                marginTop: 6,
                lineHeight: 1.5,
              }}
            >
              {isCustomMode ? (
                <span style={{ color: "#3B82F6" }}>
                  ℹ️ Custom URL will be prefixed to tracking links.
                </span>
              ) : baseUrl.includes("trycloudflare.com") ? (
                <span style={{ color: "#10B981", fontWeight: 600 }}>
                  🟢 Public HTTPS Tunnel Active: Works instantly on any phone (iOS/Android) via WhatsApp with real GPS!
                </span>
              ) : baseUrl.includes("manjugroup.lk") ? (
                <span style={{ color: "#F59E0B" }}>
                  ⚠️ Note: manjugroup.lk requires deploying this new tracking code to production first, otherwise it shows 404.
                </span>
              ) : (
                <span style={{ color: "#EF4444" }}>
                  ⚠️ Localhost link — only works on this computer. Use the Tunnel option for WhatsApp.
                </span>
              )}
            </div>
          </div>

          <button
            style={{
              ...styles.primaryBtn,
              opacity:
                !officerName.trim() || !purpose.trim() || createTokenMutation.isPending
                  ? 0.5
                  : 1,
            }}
            disabled={
              !officerName.trim() || !purpose.trim() || createTokenMutation.isPending
            }
            onClick={handleGenerate}
          >
            {createTokenMutation.isPending
              ? "Generating..."
              : "🔗 Generate Tracking Link"}
          </button>
        </>
      ) : (
        <>
          <div style={styles.successBox}>
            <div style={styles.successIcon}>✅</div>
            <h2 style={styles.sectionTitle}>Link Generated Successfully!</h2>

            <div style={styles.linkBox}>
              <code style={styles.linkCode}>{generatedLink.url}</code>
            </div>

            <div style={{ ...styles.infoRow, marginTop: 12 }}>
              <span style={styles.infoLabel}>Officer:</span>
              <span style={styles.infoValue}>{generatedLink.officerName}</span>
            </div>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Purpose:</span>
              <span style={styles.infoValue}>{generatedLink.purpose}</span>
            </div>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>Expires:</span>
              <span style={styles.infoValue}>
                {new Date(generatedLink.expiresAt).toLocaleString()}
              </span>
            </div>

            <div style={styles.actionRow}>
              <button style={styles.whatsappBtn} onClick={sendViaWhatsApp}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="white"
                  style={{ marginRight: 8 }}
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                Send via WhatsApp
              </button>
              <button style={styles.copyBtn} onClick={copyLink}>
                {copied ? "✅ Copied!" : "📋 Copy Link"}
              </button>
            </div>

            <button
              style={styles.newLinkBtn}
              onClick={() => {
                setGeneratedLink(null);
                setOfficerName("");
                setPurpose("");
              }}
            >
              + Generate Another Link
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Live Map Tab ───────────────────────────────────────────────────────────
function LiveMapTab() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());

  const sessionsQuery = trpc.tracking.liveSessions.useQuery(undefined, {
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const sessions = sessionsQuery.data ?? [];

  // Load Leaflet dynamically
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) return;

    // Load Leaflet CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // Load Leaflet JS
    const loadLeaflet = () => {
      return new Promise<void>((resolve) => {
        if ((window as any).L) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };

    loadLeaflet().then(() => {
      const L = (window as any).L;
      if (!L || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current).setView(
        [7.8731, 80.7718], // Sri Lanka center
        8
      );

      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: "abcd",
          maxZoom: 20,
        }
      ).addTo(map);

      mapRef.current = map;
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update markers when sessions change
  useEffect(() => {
    if (!mapRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    // Clear old markers that are no longer in sessions
    const currentIds = new Set(sessions.map((s) => s.tokenId));
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        mapRef.current.removeLayer(marker);
        markersRef.current.delete(id);
      }
    });

    // Add / update markers
    sessions.forEach((session) => {
      const existingMarker = markersRef.current.get(session.tokenId);

      const popupContent = `
        <div style="font-family:Inter,sans-serif;min-width:180px;">
          <strong style="font-size:14px;">${session.officerName}</strong><br/>
          <span style="color:#64748B;font-size:12px;">${session.purpose}</span><br/>
          <hr style="border:none;border-top:1px solid #E2E8F0;margin:6px 0;"/>
          <span style="font-size:12px;">📍 ${session.latitude.toFixed(5)}, ${session.longitude.toFixed(5)}</span><br/>
          ${session.accuracy ? `<span style="font-size:11px;color:#10B981;">±${Math.round(session.accuracy)}m accuracy</span><br/>` : ""}
          <span style="font-size:11px;color:#94A3B8;">${session.secondsAgo}s ago</span>
        </div>
      `;

      if (existingMarker) {
        existingMarker.setLatLng([session.latitude, session.longitude]);
        existingMarker.getPopup()?.setContent(popupContent);
      } else {
        const icon = L.divIcon({
          html: `<div style="
            width:36px;height:36px;
            background:linear-gradient(135deg,#3B82F6,#2563EB);
            border-radius:50%;
            border:3px solid white;
            box-shadow:0 2px 10px rgba(0,0,0,0.3);
            display:flex;align-items:center;justify-content:center;
            color:white;font-size:16px;font-weight:bold;
          ">${session.officerName.charAt(0).toUpperCase()}</div>`,
          className: "",
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const marker = L.marker([session.latitude, session.longitude], {
          icon,
        })
          .addTo(mapRef.current)
          .bindPopup(popupContent);

        markersRef.current.set(session.tokenId, marker);
      }
    });

    // Fit bounds if we have sessions
    if (sessions.length > 0) {
      const bounds = sessions.map(
        (s) => [s.latitude, s.longitude] as [number, number]
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [sessions]);

  return (
    <div style={styles.tabContent}>
      <div style={styles.mapHeader}>
        <h2 style={styles.sectionTitle}>
          Live Officer Locations
          {sessions.length > 0 && (
            <span style={styles.liveBadge}>
              {sessions.length} LIVE
            </span>
          )}
        </h2>
        <p style={styles.sectionDesc}>
          {sessions.length === 0
            ? "No officers are currently sharing their location."
            : `${sessions.length} officer(s) currently being tracked. Map updates every 5 seconds.`}
        </p>
      </div>

      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: 500,
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.08)",
          backgroundColor: "#1E293B",
        }}
      />

      {/* Live sessions list below map */}
      {sessions.length > 0 && (
        <div style={{ marginTop: 16 }}>
          {sessions.map((s) => (
            <div key={s.tokenId} style={styles.sessionCard}>
              <div style={styles.sessionAvatar}>
                {s.officerName.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={styles.sessionName}>{s.officerName}</div>
                <div style={styles.sessionPurpose}>{s.purpose}</div>
                <div style={styles.sessionCoords}>
                  📍 {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}
                  {s.accuracy && (
                    <span style={{ color: "#10B981", marginLeft: 8 }}>
                      ±{Math.round(s.accuracy)}m
                    </span>
                  )}
                </div>
              </div>
              <div style={styles.sessionTime}>{s.secondsAgo}s ago</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── History Tab ────────────────────────────────────────────────────────────
function HistoryTab() {
  const checkinsQuery = trpc.tracking.listCheckins.useQuery(
    { limit: 50 },
    { refetchInterval: 10000 }
  );

  const clearHistoryMutation = trpc.tracking.clearHistory.useMutation({
    onSuccess: () => {
      checkinsQuery.refetch();
    },
  });

  const checkins = checkinsQuery.data ?? [];

  return (
    <div style={styles.tabContent}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={styles.sectionTitle}>Check-in History</h2>
          <p style={styles.sectionDesc}>
            Recent location check-ins from sales officers.
          </p>
        </div>
        {checkins.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm("Are you sure you want to clear test check-in history?")) {
                clearHistoryMutation.mutate();
              }
            }}
            style={{
              padding: "8px 14px",
              backgroundColor: "rgba(239, 68, 68, 0.15)",
              color: "#EF4444",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            🗑️ Clear History (පරණ Records මකන්න)
          </button>
        )}
      </div>

      {checkins.length === 0 ? (
        <div style={styles.emptyState}>
          <p>📭 No check-ins recorded yet.</p>
          <p style={{ color: "#64748B", fontSize: 13 }}>
            Generate a tracking link and send it to a sales officer to get
            started.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {checkins.map((c) => (
            <div key={c.id} style={styles.checkinCard}>
              <div style={{ flex: 1 }}>
                <div style={styles.sessionName}>{c.officerName}</div>
                <div style={styles.sessionPurpose}>{c.purpose}</div>
                <div style={styles.sessionCoords}>
                  📍 {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}
                  {c.accuracy && (
                    <span style={{ color: "#10B981", marginLeft: 8 }}>
                      ±{Math.round(c.accuracy)}m
                    </span>
                  )}
                </div>
              </div>
              <div style={{ textAlign: "right" as const }}>
                <div style={styles.sessionTime}>
                  {new Date(c.checkedInAt).toLocaleTimeString()}
                </div>
                <div style={{ fontSize: 11, color: "#475569" }}>
                  {new Date(c.checkedInAt).toLocaleDateString()}
                </div>
                <a
                  href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: 12, color: "#3B82F6" }}
                >
                  View Map →
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tokens Tab ─────────────────────────────────────────────────────────────
function TokensTab() {
  const tokensQuery = trpc.tracking.listTokens.useQuery(undefined, {
    refetchInterval: 10000,
  });
  const deactivateMutation = trpc.tracking.deactivateToken.useMutation({
    onSuccess: () => tokensQuery.refetch(),
  });

  const tokens = tokensQuery.data ?? [];

  return (
    <div style={styles.tabContent}>
      <h2 style={styles.sectionTitle}>All Tracking Links</h2>
      <p style={styles.sectionDesc}>
        Manage all generated tracking links.
      </p>

      {tokens.length === 0 ? (
        <div style={styles.emptyState}>
          <p>📭 No tracking links generated yet.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tokens.map((t) => (
            <div key={t.id} style={styles.tokenCard}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={styles.sessionName}>{t.officerName}</span>
                  {t.isExpired ? (
                    <span style={styles.expiredBadge}>EXPIRED</span>
                  ) : !t.isActive ? (
                    <span style={styles.deactivatedBadge}>DEACTIVATED</span>
                  ) : (
                    <span style={styles.activeBadge}>ACTIVE</span>
                  )}
                </div>
                <div style={styles.sessionPurpose}>{t.purpose}</div>
                <div style={{ fontSize: 12, color: "#64748B" }}>
                  Created: {new Date(t.createdAt).toLocaleString()} •{" "}
                  {t.checkinCount} check-in(s)
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {t.isActive && !t.isExpired && (
                  <button
                    style={styles.deactivateBtn}
                    onClick={() =>
                      deactivateMutation.mutate({ token: t.token })
                    }
                    disabled={deactivateMutation.isPending}
                  >
                    Deactivate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    background: "#0F172A",
    color: "#F8FAFC",
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    padding: "24px",
  },
  header: {
    maxWidth: 1000,
    margin: "0 auto 24px",
  },
  backLink: {
    color: "#64748B",
    textDecoration: "none",
    fontSize: 14,
    marginBottom: 8,
    display: "inline-block",
  },
  title: {
    fontSize: 28,
    fontWeight: 700,
    color: "#F8FAFC",
    margin: "8px 0 0",
    display: "flex",
    alignItems: "center",
  },
  tabs: {
    maxWidth: 1000,
    margin: "0 auto 24px",
    display: "flex",
    gap: 4,
    background: "rgba(30,41,59,0.6)",
    borderRadius: 14,
    padding: 4,
    overflowX: "auto" as const,
  },
  tab: {
    flex: 1,
    padding: "12px 16px",
    background: "transparent",
    border: "none",
    borderRadius: 10,
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    transition: "all 0.2s",
    whiteSpace: "nowrap" as const,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    background: "rgba(59,130,246,0.15)",
    color: "#3B82F6",
    fontWeight: 600,
  },
  content: {
    maxWidth: 1000,
    margin: "0 auto",
  },
  tabContent: {
    background: "rgba(30,41,59,0.5)",
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.06)",
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: "#F8FAFC",
    margin: "0 0 8px",
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  sectionDesc: {
    fontSize: 14,
    color: "#94A3B8",
    margin: "0 0 24px",
    lineHeight: 1.5,
  },
  formGroup: {
    marginBottom: 18,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    color: "#CBD5E1",
    marginBottom: 6,
  },
  input: {
    width: "100%",
    padding: "12px 16px",
    background: "rgba(15,23,42,0.6)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 12,
    color: "#F8FAFC",
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box" as const,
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
    marginTop: 8,
    boxShadow: "0 4px 15px rgba(59,130,246,0.3)",
  },
  successBox: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 12,
  },
  successIcon: {
    fontSize: 48,
  },
  linkBox: {
    width: "100%",
    padding: "14px 16px",
    background: "rgba(59,130,246,0.08)",
    borderRadius: 12,
    border: "1px solid rgba(59,130,246,0.2)",
    overflow: "hidden",
  },
  linkCode: {
    fontSize: 13,
    color: "#93C5FD",
    wordBreak: "break-all" as const,
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    width: "100%",
    padding: "8px 0",
    borderBottom: "1px solid rgba(255,255,255,0.04)",
  },
  infoLabel: {
    fontSize: 13,
    color: "#64748B",
  },
  infoValue: {
    fontSize: 14,
    color: "#E2E8F0",
    fontWeight: 600,
  },
  actionRow: {
    display: "flex",
    gap: 10,
    width: "100%",
    marginTop: 16,
  },
  whatsappBtn: {
    flex: 1,
    padding: "14px 20px",
    background: "#25D366",
    color: "white",
    border: "none",
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 15px rgba(37,211,102,0.3)",
  },
  copyBtn: {
    padding: "14px 20px",
    background: "rgba(255,255,255,0.06)",
    color: "#94A3B8",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  },
  newLinkBtn: {
    width: "100%",
    padding: "12px",
    background: "transparent",
    color: "#3B82F6",
    border: "1px solid rgba(59,130,246,0.2)",
    borderRadius: 14,
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 12,
  },
  mapHeader: {
    marginBottom: 16,
  },
  liveBadge: {
    fontSize: 11,
    fontWeight: 700,
    color: "#EF4444",
    background: "rgba(239,68,68,0.1)",
    padding: "3px 10px",
    borderRadius: 12,
    letterSpacing: "0.05em",
  },
  sessionCard: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "14px 16px",
    background: "rgba(255,255,255,0.03)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.05)",
  },
  sessionAvatar: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #3B82F6, #2563EB)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
    fontWeight: 700,
    color: "white",
    flexShrink: 0,
  },
  sessionName: {
    fontSize: 15,
    fontWeight: 600,
    color: "#F8FAFC",
  },
  sessionPurpose: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  sessionCoords: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 4,
    fontFamily: "'JetBrains Mono', monospace",
  },
  sessionTime: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: 500,
  },
  emptyState: {
    textAlign: "center" as const,
    padding: "40px 20px",
    color: "#94A3B8",
    fontSize: 15,
  },
  checkinCard: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "14px 16px",
    background: "rgba(255,255,255,0.03)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.05)",
  },
  tokenCard: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "14px 16px",
    background: "rgba(255,255,255,0.03)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.05)",
  },
  activeBadge: {
    fontSize: 10,
    fontWeight: 700,
    color: "#10B981",
    background: "rgba(16,185,129,0.1)",
    padding: "2px 8px",
    borderRadius: 8,
    letterSpacing: "0.05em",
  },
  expiredBadge: {
    fontSize: 10,
    fontWeight: 700,
    color: "#F59E0B",
    background: "rgba(245,158,11,0.1)",
    padding: "2px 8px",
    borderRadius: 8,
    letterSpacing: "0.05em",
  },
  deactivatedBadge: {
    fontSize: 10,
    fontWeight: 700,
    color: "#EF4444",
    background: "rgba(239,68,68,0.1)",
    padding: "2px 8px",
    borderRadius: 8,
    letterSpacing: "0.05em",
  },
  deactivateBtn: {
    padding: "8px 16px",
    background: "rgba(239,68,68,0.1)",
    color: "#EF4444",
    border: "1px solid rgba(239,68,68,0.2)",
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
};

