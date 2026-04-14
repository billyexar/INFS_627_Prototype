const phoneTitle = document.getElementById("phone-title");
const phoneContent = document.getElementById("phone-content");
const stageTabs = document.querySelectorAll(".stage-tab");
const prevStageButton = document.getElementById("prev-stage");
const nextStageButton = document.getElementById("next-stage");
const stageIndicator = document.getElementById("stage-indicator");

const appState = {
  avoidSlippery: true,
  haptic: true,
  intensity: 50,
  travelMode: "wheelchair",
  selectedEntrance: "Entrance B (elevator available)",
  assistanceEntrance: "Entrance B",
  assistanceType: "Entrance support",
  assistanceNote: "Need help finding the accessible door",
  chat: [
    "Hi — I'm at Entrance B and need a hand with the accessible door.",
    "Hi, this is Andrew. I can meet you there in about two minutes.",
  ],
  selectedDoor: "Door A",
  navMode: "audio-map",
  elevatorFilter: "all",
  rerouting: false,
  routePreference: "smoothest",
  altRoute: "b",
  callModalOpen: false,
  selectedFeature: "Indoor-to-Outdoor Seam",
  destinationFeedback: "",
};

const stageMeta = {
  0: { title: "MoveSafe · Home" },
  1: { title: "Location permission" },
  2: { title: "Accessibility Profile" },
  3: { title: "Route Feasibility" },
  4: { title: "Help & Assistance" },
  5: { title: "Live Chat" },
  6: { title: "Assistance Request" },
  7: { title: "Reroute · Berri-UQAM" },
  8: { title: "Alternative routes" },
  9: { title: "Heading to Elevator B" },
  10: { title: "Arrived · Elevator B" },
  11: { title: "Live Camera Guidance" },
  12: { title: "Board · Berri-UQAM" },
  13: { title: "On Green Line" },
  14: { title: "McGill · Platform" },
  15: { title: "McGill · B1" },
  16: { title: "Trip complete" },
  17: { title: "In-station navigation" },
  18: { title: "Live elevator status" },
  19: { title: "Exit · Destination" },
};

let currentStage = 0;
const totalStages = Object.keys(stageMeta).length;

function renderStatusItems() {
  const all = [
    { label: "Elevator A (1F-B1)", type: "good" },
    { label: "Elevator B (1F-B2)", type: "bad" },
    { label: "Elevator C (B1-B2)", type: "good" },
  ];
  if (appState.elevatorFilter === "available") {
    return all.filter((item) => item.type === "good");
  }
  if (appState.elevatorFilter === "out") {
    return all.filter((item) => item.type === "bad");
  }
  return all;
}

function statusTag(type) {
  return type === "good"
    ? '<span class="status-tag good">Available</span>'
    : '<span class="status-tag bad">Out of service</span>';
}

function msMapEmbedSrc(query, zoom = 16) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&hl=en&output=embed`;
}

function renderMapEmbedSection(query, zoom, caption, title, ariaLabel) {
  return `
    <div class="ms-google-route-map ms-google-route-map--context" role="region" aria-label="${ariaLabel}">
      <iframe
        class="ms-google-route-map__frame"
        src="${msMapEmbedSrc(query, zoom)}"
        title="${title}"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        allowfullscreen
      ></iframe>
      <p class="ms-google-route-map__caption">${caption}</p>
    </div>`;
}

function renderStepRibbon(steps) {
  return `
    <ol class="ms-step-ribbon" aria-label="Turn-by-turn summary">
      ${steps.map((step) => `<li class="ms-step-ribbon__item">${step}</li>`).join("")}
    </ol>`;
}

function renderElevatorStatusMap() {
  const tiles = renderStatusItems()
    .map(
      (item) => `
    <div class="ms-lift-tile ms-lift-tile--${item.type}">
      <span class="ms-lift-tile__icon" aria-hidden="true">🛗</span>
      <div class="ms-lift-tile__body">
        <p class="ms-lift-tile__name">${item.label}</p>
        <p class="ms-lift-tile__state">${item.type === "good" ? "Operational" : "Unavailable"}</p>
      </div>
      ${item.type === "good" ? '<span class="ms-status-pill ms-status-pill--ok">OK</span>' : '<span class="ms-status-pill ms-status-pill--bad">Down</span>'}
    </div>`,
    )
    .join("");
  return `
    <div class="ms-visual-stack">
      <div class="ms-facility-overview" role="region" aria-label="Lift status at a glance">
        <p class="ms-facility-overview__eyebrow">Live infrastructure</p>
        <div class="ms-facility-overview__grid">${tiles}</div>
      </div>
      ${renderMapEmbedSection(
        "Berri-UQAM Montreal metro station",
        16,
        "Station reference · Berri-UQAM",
        "Berri-UQAM on the map",
        "Station area map",
      )}
    </div>`;
}

const msBackIcon = `<svg class="ms-back__icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6"/></svg>`;

const msIconMap = `<svg class="ms-icon-map" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg"><path stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 9 4.5l6 3 6-3v13l-6 3-6-3-6 3V7.5z"/><path stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="M9 4.5v13M15 7.5v13"/></svg>`;

const msIconProfile = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0H5z"/></svg>`;

function msTopBar(opts = {}) {
  const showBack = opts.showBack !== false;
  const backAction = opts.backAction || "back-home";
  const mapAction = opts.mapAction || "icon-map";
  return `
    <div class="ms-topbar">
      ${
        showBack
          ? `<button type="button" class="ms-back" data-action="${backAction}" aria-label="Back">${msBackIcon}<span class="ms-back__label">Back</span></button>`
          : `<span class="ms-back ms-back--placeholder" aria-hidden="true">${msBackIcon}<span class="ms-back__label">Back</span></span>`
      }
      <div class="ms-icon-row">
        <button type="button" class="ms-icon-btn" data-action="${mapAction}" aria-label="Map">${msIconMap}</button>
        <button type="button" class="ms-icon-btn" data-action="go-profile" aria-label="Profile">${msIconProfile}</button>
      </div>
    </div>`;
}

function berriHero(lines) {
  const sub = lines?.sub || "B1 · To Green Line platform";
  const eyebrow = lines?.eyebrow || "";
  return `
    <header class="ms-hero">
      ${eyebrow ? `<p class="ms-hero__eyebrow">${eyebrow}</p>` : ""}
      <h2 class="ms-hero__title">Berri-UQAM</h2>
      <p class="ms-hero__sub">${sub}</p>
      <span class="ms-pill">Wheelchair mode active</span>
    </header>`;
}

function mcGillHero(title, badge, sub) {
  return `
    <header class="ms-hero">
      ${badge ? `<span class="ms-pill ms-pill--success">${badge}</span>` : ""}
      <h2 class="ms-hero__title">${title}</h2>
      <p class="ms-hero__sub">${sub}</p>
      <span class="ms-pill">Wheelchair mode active</span>
    </header>`;
}

function renderTripArcMap() {
  const embedSrc =
    "https://www.google.com/maps?q=45.5082,-73.5675&z=14&hl=en&output=embed";
  return `
    <div class="ms-google-route-map" role="region" aria-label="Route map">
      <iframe
        class="ms-google-route-map__frame"
        src="${embedSrc}"
        title="Montreal — route map (Google Maps)"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        allowfullscreen
      ></iframe>
      <p class="ms-google-route-map__caption">Step-free corridor · Montreal city centre</p>
    </div>`;
}

function renderRerouteSplitMap() {
  return `
    <div class="ms-visual-stack">
      <div class="ms-nav-image-card" role="region" aria-label="Alternative route navigation preview">
        <img src="./alternative_route.png" alt="Navigation preview showing elevator A out of service and recommended Elevator B route" loading="lazy" />
      </div>
      <div class="ms-route-compare" role="region" aria-label="Route comparison">
        <article class="ms-route-option ms-route-option--blocked">
          <p class="ms-route-option__title">Via Elevator A</p>
          <p class="ms-route-option__meta">Shortest but currently unavailable</p>
          <div class="ms-route-option__chips">
            <span class="ms-status-pill ms-status-pill--bad">Out of service</span>
            <span class="ms-chip-muted">45 m</span>
          </div>
        </article>
        <article class="ms-route-option ms-route-option--recommended">
          <p class="ms-route-option__title">Via Elevator B</p>
          <p class="ms-route-option__meta">Stable step-free path</p>
          <div class="ms-route-option__chips">
            <span class="ms-status-pill ms-status-pill--ok">Recommended</span>
            <span class="ms-chip-muted">95 m · ~3 min</span>
          </div>
        </article>
      </div>
    </div>`;
}

function renderHeadingElevBMap(userAtElevator = false) {
  const steps = userAtElevator
    ? ["Elevator B reached", "Take elevator to platform level", "Follow Green Line boarding signs"]
    : ["Go ahead for 25 metres", "Turn right near lift bank", "Keep step-free route to Elevator B"];
  const lead = userAtElevator ? "Arrived at Elevator B" : "Turn right and go ahead for 25 metres";
  const eta = userAtElevator ? "1.0 min" : "1.0 min";
  const distance = userAtElevator ? "28.0 m" : "53.0 m";
  return `
    <div class="ms-visual-stack">
      <div class="ms-nav-image-card" role="region" aria-label="In-station navigation preview">
        <img src="./instation_naviagtion.png" alt="In-station navigation preview showing route to Elevator B" loading="lazy" />
      </div>
      <div class="ms-reroute-progress" role="region" aria-label="Reroute progress">
        <div class="ms-reroute-progress__bar">
          <span class="ms-reroute-progress__step is-done">A blocked</span>
          <span class="ms-reroute-progress__step ${userAtElevator ? "is-done" : "is-active"}">To Elevator B</span>
          <span class="ms-reroute-progress__step ${userAtElevator ? "is-active" : ""}">Platform</span>
        </div>
      </div>
      ${renderStepRibbon(steps)}
      <div class="ms-route-digest" role="region" aria-label="Live route status">
        <div class="ms-route-digest__row ms-route-digest__row--ok">
          <span class="ms-route-digest__icon" aria-hidden="true">\u{1F6D7}</span>
          <div>
            <p class="ms-route-digest__title">Elevator B</p>
            <p class="ms-route-digest__meta">Operational · updated just now</p>
          </div>
          <span class="ms-status-pill ms-status-pill--ok">Open</span>
        </div>
      </div>
    </div>`;
}

function renderBoardingPlatformMap() {
  return `
    <div class="ms-visual-stack">
      <div class="ms-transit-board" role="region" aria-label="Boarding information">
        <div class="ms-transit-board__line" data-line="green">Green Line</div>
        <p class="ms-transit-board__dir">Direction · Angrignon</p>
        <p class="ms-transit-board__detail">Board from this platform · 3 stops to McGill</p>
        <ul class="ms-transit-board__list">
          <li>Wait behind the tactile strip</li>
          <li>Step-free path from Elevator B to the train</li>
        </ul>
      </div>
      ${renderMapEmbedSection(
        "Berri-UQAM metro station Montreal",
        18,
        "Platform area · Berri-UQAM",
        "Berri-UQAM platform reference",
        "Platform map reference",
      )}
    </div>`;
}

function renderTrainTimeline() {
  return `
    <div class="ms-card">
      <p class="ms-card__title" style="font-size:1.15rem;margin-bottom:0.35rem">3 stops to McGill</p>
      <p class="ms-card__meta" style="display:flex;align-items:center;gap:0.35rem;margin-bottom:0.75rem">
        <span aria-hidden="true">\u{1F514}</span> We'll remind you when it's time to get off.
      </p>
      <div class="ms-train-progress" role="list" aria-label="Stops on this trip">
        <div class="ms-train-progress__track" aria-hidden="true"></div>
        <div class="ms-train-progress__marks">
          <span class="ms-train-stop"><span class="ms-train-stop__dot"></span><span class="ms-train-stop__label">Berri-UQAM</span></span>
          <span class="ms-train-stop"><span class="ms-train-stop__dot"></span><span class="ms-train-stop__label">St-Laurent</span></span>
          <span class="ms-train-stop"><span class="ms-train-stop__dot"></span><span class="ms-train-stop__label">P. Arts</span></span>
          <span class="ms-train-stop ms-train-stop--goal"><span class="ms-train-stop__dot"></span><span class="ms-train-stop__label">McGill</span></span>
        </div>
        <div class="ms-train-progress__vehicle" aria-hidden="true"><span class="ms-train-progress__vehicle-body"></span></div>
      </div>
      <div class="ms-card--muted" style="margin:0;padding:0.55rem;border-radius:10px;border:1px solid var(--line)">
        <p class="ms-card__meta" style="margin:0">Next station: <strong style="color:var(--brand-text)">Saint-Laurent (1 min)</strong></p>
      </div>
    </div>`;
}

function renderMcGillStreetMap() {
  return `
    <div class="ms-visual-stack">
      ${renderMapEmbedSection(
        "McGill metro station University Street exit Montreal",
        17,
        "Street level · University St exit area",
        "McGill exit area",
        "Exit street map",
      )}
      <p class="ms-visual-footnote">You are near the University Street exit · outdoor navigation can continue from here</p>
    </div>`;
}

function renderMcGillPlatformMap() {
  return `
    <div class="ms-visual-stack">
      ${renderMapEmbedSection(
        "McGill metro station Montreal platform",
        18,
        "McGill station · platform level",
        "McGill metro platform",
        "McGill platform reference",
      )}
      <ul class="ms-bullet-summary">
        <li><strong>Next</strong> · Elevator 1 toward concourse (~40 m from train doors)</li>
        <li><span class="ms-status-pill ms-status-pill--ok">Live</span> Step-free path confirmed</li>
      </ul>
    </div>`;
}

function renderMcGillConcourseMap() {
  return `
    <div class="ms-visual-stack">
      ${renderMapEmbedSection(
        "McGill metro Montreal De Maisonneuve concourse",
        17,
        "Concourse · fare gates toward Exit A",
        "McGill concourse",
        "Concourse map reference",
      )}
      <ul class="ms-bullet-summary">
        <li>Pass fare gates, then follow signs to <strong>Accessible Exit A</strong></li>
        <li>About 60 m · stay in the marked corridor</li>
      </ul>
    </div>`;
}

function renderLiveCamViewport() {
  return `
    <div class="ms-camera-shell" role="region" aria-label="Live guidance overlay">
      <div class="ms-camera-chrome">
        <span class="ms-camera-rec"><span class="ms-camera-rec__dot" aria-hidden="true"></span> Live guidance</span>
        <span class="ms-camera-badge">Entrance assist</span>
      </div>
      <div class="ms-camera-viewport">
        <p class="ms-camera-viewport__title">Guidance overlay</p>
        <p class="ms-camera-viewport__hint">Follow these cues to reach Entrance B on a step-free path.</p>
        <div class="ms-camera-overlays">
          <span class="ms-camera-pill ms-camera-pill--primary">Entrance B · 12 m</span>
          <span class="ms-camera-pill">Accessible door ahead</span>
          <span class="ms-camera-pill ms-camera-pill--ghost">Slight right</span>
        </div>
      </div>
    </div>`;
}

function renderIndoorSimpleMap() {
  return `
    <div class="ms-visual-stack">
      <div class="ms-nav-image-card" role="region" aria-label="In-station navigation preview">
        <img src="./instation_naviagtion.png" alt="In-station step-free navigation preview" loading="lazy" />
      </div>
      ${renderStepRibbon([
        "Go straight ~50 m on the step-free corridor",
        "Take Elevator B (live status · available)",
        "Continue toward the Green Line platform",
      ])}
    </div>`;
}

function locationModalHtml() {
  return `
    <div class="ms-modal-host">
      <div class="ms-dim-layer">
        <div class="ms-screen" style="padding-top:0">
          ${msTopBar({ showBack: false, mapAction: "noop-map" })}
          <header class="ms-hero"><h2 class="ms-hero__title">MoveSafe</h2><p class="ms-hero__sub">Plan your trip and check accessibility before you go</p></header>
          <div class="ms-card ms-card--muted" style="margin-top:0.25rem;height:48px"></div>
          <div class="ms-map-slot ms-map-slot--modal">${renderMapEmbedSection("45.5082,-73.5675", 13, "Route preview (dimmed)", "Montreal route preview", "Route preview map")}</div>
          <div style="display:flex;gap:0.5rem;margin:0.5rem 0.75rem"><div class="ms-card" style="flex:1;margin:0;min-height:52px"></div><div class="ms-card" style="flex:1;margin:0;min-height:52px"></div></div>
          <button type="button" class="ms-btn ms-btn--primary" style="margin-top:0.25rem" data-action="noop-check">Check Route</button>
        </div>
      </div>
      <div class="ms-modal-backdrop" aria-hidden="true"></div>
      <div class="ms-modal" role="dialog" aria-modal="true" aria-labelledby="loc-title">
        <h4 id="loc-title">Share real-time location?</h4>
        <p>Allow location sharing for live route guidance and accessibility updates during your trip.</p>
        <div class="ms-modal-actions">
          <button type="button" class="ms-btn ms-btn--ghost" data-action="deny-location">Not now</button>
          <button type="button" class="ms-btn ms-btn--primary" data-action="confirm-location">Allow</button>
        </div>
      </div>
    </div>`;
}

function getStageTemplate(stage) {
  const statusItems = renderStatusItems()
    .map((item) => `<div class="status-item"><strong>${item.label}</strong>${statusTag(item.type)}</div>`)
    .join("");

  const helpCallOverlay = appState.callModalOpen
    ? `
    <div class="ms-modal-host" style="position:fixed;inset:0;z-index:5;min-height:auto">
      <div class="ms-modal-backdrop"></div>
      <div class="ms-modal" role="dialog" aria-modal="true" aria-labelledby="call-title">
        <div style="text-align:center;font-size:2rem;margin-bottom:0.35rem" aria-hidden="true">📞</div>
        <h4 id="call-title" style="text-align:center">Call station support?</h4>
        <p style="text-align:center;font-weight:700;color:var(--brand-text)">514-777-7777</p>
        <div class="ms-modal-actions">
          <button type="button" class="ms-btn ms-btn--ghost" data-action="toggle-call-modal">Cancel</button>
          <button type="button" class="ms-btn" style="background:var(--brand-error);color:#fff;border:none;flex:1" data-action="toggle-call-modal">Call now</button>
        </div>
      </div>
    </div>`
    : "";

  const templates = {
    0: `
      <div class="ms-screen">
        ${msTopBar({ showBack: false, mapAction: "back-home" })}
        <header class="ms-hero">
          <h2 class="ms-hero__title">MoveSafe</h2>
        </header>
        <div class="ms-card ms-card--muted">
          <p class="ms-card__label">Trip planning</p>
          <label class="ms-form-label" for="ms-start">Current address</label>
          <div style="display:flex;align-items:center;gap:0.35rem"><span style="color:var(--brand-success);font-size:1.1rem">●</span><input id="ms-start" class="ms-input" type="text" placeholder="Enter starting location" /></div>
          <label class="ms-form-label" for="ms-end">Destination address</label>
          <div style="display:flex;align-items:center;gap:0.35rem"><span style="color:var(--brand-error);font-size:1.1rem">●</span><input id="ms-end" class="ms-input" type="text" placeholder="Enter destination" /></div>
        </div>
        <div class="ms-map-slot">${renderTripArcMap()}</div>
        <div class="ms-card ms-card--trip-feasible">
          <div class="ms-trip-feasible__row">
            <div class="ms-trip-feasible__check" aria-hidden="true">✓</div>
            <div class="ms-trip-feasible__text">
              <p class="ms-trip-feasible__title">Trip feasible</p>
              <p class="ms-trip-feasible__meta">ETA 25 min · No issues</p>
            </div>
          </div>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-next-stage="3">Check Route</button>
      </div>`,
    1: `<div class="ms-screen">${locationModalHtml()}</div>`,
    2: `
      <div class="ms-screen">
        ${msTopBar({ mapAction: "back-home" })}
        <header class="ms-hero">
          <h2 class="ms-hero__title">Accessibility Profile</h2>
          <p class="ms-hero__sub">Set your route and alert preferences</p>
        </header>
        <div class="ms-card">
          <p class="ms-card__label">Travel mode</p>
          <button type="button" class="ms-radio-card ${appState.travelMode === "wheelchair" ? "selected" : ""}" data-action="travel-mode" data-value="wheelchair">
            <span class="ms-radio-dot" aria-hidden="true"></span>
            <span><span class="ms-card__title" style="display:inline;font-size:0.95rem">Wheelchair mode</span><span class="ms-card__meta" style="display:block">Step-free routing priority</span></span>
            ${appState.travelMode === "wheelchair" ? `<span class="check-lg" style="width:28px;height:28px;font-size:1rem;margin:0">✓</span>` : ""}
          </button>
          <button type="button" class="ms-radio-card ${appState.travelMode === "low" ? "selected" : ""}" data-action="travel-mode" data-value="low">
            <span class="ms-radio-dot" aria-hidden="true"></span>
            <span><span class="ms-card__title" style="display:inline;font-size:0.95rem">Low-mobility mode</span><span class="ms-card__meta" style="display:block">Extra rest points & gentle grades</span></span>
          </button>
        </div>
        <div class="ms-card">
          <div class="mock-row"><strong style="color:var(--brand-text)">Avoid icy & slippery paths</strong><button class="toggle-btn ${appState.avoidSlippery ? "on" : ""}" data-action="toggle-avoid" type="button" aria-label="Toggle avoid slippery paths"></button></div>
        </div>
        <div class="ms-card">
          <div class="mock-row"><strong style="color:var(--brand-text)">Haptic feedback</strong><button class="toggle-btn ${appState.haptic ? "on" : ""}" data-action="toggle-haptic" type="button" aria-label="Toggle haptic feedback"></button></div>
          <p class="ms-form-label">Vibration strength</p>
          <input class="slider-input" data-action="intensity" type="range" min="0" max="100" value="${appState.intensity}" />
          <div class="mock-row small-text"><span>Low</span><span>Med</span><span>High</span></div>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-action="save-profile">Save</button>
      </div>`,
    3: `
      <div class="ms-screen">
        ${msTopBar({})}
        <header class="ms-hero">
          <h2 class="ms-hero__title">Route Feasibility</h2>
          <p class="ms-hero__sub">Review the recommended entrance and route issues</p>
        </header>
        <div class="ms-card ms-card--muted">
          <div style="display:flex;gap:0.65rem;align-items:flex-start">
            <div class="check-lg" style="width:40px;height:40px;font-size:1.2rem;margin:0;flex-shrink:0">✓</div>
            <div>
              <p class="ms-card__title" style="margin:0">Accessible route confirmed</p>
              <p class="ms-card__meta" style="margin-top:0.35rem"><span class="ms-pill" style="margin:0;font-size:0.65rem">Recommended next step</span> <strong style="color:var(--brand-text)">Go to Entrance B</strong></p>
            </div>
          </div>
        </div>
        <div class="ms-card">
          <p class="ms-card__title">Recommended entrance</p>
          <div class="ms-card--muted" style="margin:0.5rem 0 0;padding:0.55rem;border-radius:10px;border:1px solid var(--line)">
            <p style="margin:0;font-size:0.9rem;color:var(--brand-text)"><span style="color:var(--brand-success);font-size:1rem">●</span> <strong>Entrance B</strong> (elevator available)</p>
          </div>
          <hr style="border:none;border-top:1px solid var(--line);margin:0.75rem 0" />
          <p class="ms-card__label" style="text-transform:none">Why this entrance?</p>
          <p class="ms-card__meta" style="color:var(--brand-text);margin:0">Automatic door + step-free access</p>
        </div>
        <div class="ms-card">
          <p class="ms-card__title">Expected obstacles</p>
          <p style="margin:0.35rem 0 0"><span style="color:var(--brand-warning)">●</span> <strong style="color:var(--brand-text)">Elevator warning</strong></p>
          <p class="ms-card__meta">One elevator may have delays near Entrance A</p>
          <hr style="border:none;border-top:1px solid var(--line);margin:0.75rem 0" />
          <ul style="margin:0;padding-left:1.1rem;color:var(--brand-text);font-size:0.88rem;line-height:1.5">
            <li>Steep ramp</li>
            <li>Narrow pathway</li>
          </ul>
        </div>
        <button type="button" class="ms-btn ms-btn--outline" data-next-stage="11">Continue to Entrance</button>
        <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="4">Need Assistance?</button>
      </div>`,
    4: `
      <div class="ms-screen ms-screen--help" style="position:relative">
        ${msTopBar({})}
        <header class="ms-hero">
          <h2 class="ms-hero__title">Help & Assistance</h2>
        </header>
        <div class="ms-screen__body">
          <div class="ms-card ms-card--muted">
            <p class="ms-card__title">Meeting point</p>
            <p class="ms-card__meta"><span class="ms-pill" style="margin:0 0.35rem 0 0">Entrance B</span></p>
            <p class="ms-card__meta">Estimated arrival: <strong style="color:var(--brand-success)">2 min</strong></p>
          </div>
          <div class="ms-card ms-card--muted">
            <p class="ms-card__title" style="display:flex;align-items:center;gap:0.35rem"><span class="ms-pill" style="margin:0">?</span> Support options</p>
            <div style="display:flex;gap:0.5rem;margin-top:0.65rem">
              <div class="ms-card" style="margin:0;flex:1;padding:0.55rem">
                <p style="margin:0"><span style="color:var(--brand-success)">●</span> <strong>Live chat</strong></p>
                <p class="ms-card__meta">Message support staff.</p>
                <button type="button" class="ms-btn ms-btn--ghost" style="width:100%;margin:0.45rem 0 0;padding:0.45rem" data-next-stage="5">Open chat</button>
              </div>
              <div class="ms-card" style="margin:0;flex:1;padding:0.55rem">
                <p style="margin:0"><span style="color:var(--brand-error)">●</span> <strong>Emergency</strong></p>
                <p class="ms-card__meta">Call station support.</p>
                <button type="button" class="ms-btn ms-btn--ghost" style="width:100%;margin:0.45rem 0 0;padding:0.45rem;background:rgb(200 30 30 / 12%);color:var(--brand-error);border-color:rgb(200 30 30 / 35%)" data-action="toggle-call-modal">Call now</button>
              </div>
            </div>
          </div>
        </div>
        <p class="ms-hero__title" style="font-size:1rem;margin:0.2rem 0.85rem 0.25rem">Need help at the entrance?</p>
        <p class="ms-card__meta" style="margin:0 0.85rem 0.15rem">Request staff assistance before continuing to station entrance guidance.</p>
        <button type="button" class="ms-btn ms-btn--primary" data-next-stage="6">Request Assistance</button>
        ${helpCallOverlay}
      </div>`,
    5: `
      <div class="ms-screen ms-screen--chat">
        ${msTopBar({})}
        <header class="ms-hero"><h2 class="ms-hero__title">Live Chat</h2></header>
        <div class="ms-card ms-card--muted" style="display:flex;gap:0.65rem;align-items:center;margin-bottom:0.35rem">
          <div class="check-lg" style="width:36px;height:36px;margin:0;font-size:0.95rem;background:var(--brand-secondary);color:#fff">A</div>
          <div><p class="ms-card__title" style="margin:0">Andrew — Support Staff</p><p class="ms-card__meta" style="margin:0">Online now</p></div>
        </div>
        <div class="ms-card ms-chat-thread" style="padding:0.5rem 0.65rem;overflow-y:auto">
          ${appState.chat
            .map((message, idx) =>
              idx % 2 === 0
                ? `<div style="display:flex;justify-content:flex-end;gap:0.35rem;margin:0.35rem 0;align-items:flex-end"><div class="ms-card" style="margin:0;padding:0.45rem 0.55rem;max-width:78%;background:var(--brand-bg);border:1px solid var(--line)">${message}</div><div class="check-lg" style="width:26px;height:26px;margin:0;font-size:0.75rem;background:rgb(83 83 83 / 15%);color:var(--brand-text)">E</div></div>`
                : `<div style="display:flex;gap:0.35rem;margin:0.35rem 0;align-items:flex-end"><div class="check-lg" style="width:26px;height:26px;margin:0;font-size:0.75rem;background:var(--brand-secondary);color:#fff">A</div><div class="ms-card ms-card--muted" style="margin:0;padding:0.45rem 0.55rem;max-width:78%">${message}</div></div>`,
            )
            .join("")}
        </div>
        <div class="ms-chat-compose" style="display:flex;gap:0.5rem;align-items:center">
          <input id="chat-input" class="ms-input" type="text" placeholder="Type a message..." style="flex:1;margin:0" />
          <button type="button" class="ms-btn ms-btn--primary" style="width:auto;margin:0;padding:0.55rem 0.85rem" data-action="send-chat">Send</button>
        </div>
      </div>`,
    6: `
      <div class="ms-screen ms-screen--assist">
        ${msTopBar({})}
        <header class="ms-hero"><h2 class="ms-hero__title">Assistance Request</h2></header>
        <div class="ms-screen__body">
          <label class="ms-form-label" style="margin-left:0.65rem;margin-right:0.65rem">Meeting entrance</label>
          <div style="margin:0 0.75rem" class="ms-card ms-card--muted">
            <p style="margin:0"><span class="ms-pill" style="margin:0">● Entrance B</span></p>
          </div>
          <label class="ms-form-label" style="margin-left:0.65rem">Type of Assistance</label>
          <div style="margin:0 0.75rem">
            <select class="ms-input" data-action="assist-type" aria-label="Type of assistance">
              <option ${appState.assistanceType === "Entrance support" ? "selected" : ""}>Entrance support</option>
              <option>Platform escort</option>
              <option>Elevator help</option>
            </select>
          </div>
          <label class="ms-form-label" style="margin-left:0.65rem">Short note</label>
          <textarea class="ms-textarea" style="margin:0 0.75rem;width:calc(100% - 1.5rem);display:block" data-action="assist-note" rows="4" placeholder="Need help finding the accessible door">${appState.assistanceNote}</textarea>
          <div class="ms-card ms-card--muted" style="background:rgb(83 83 83 / 8%)">
            <p class="ms-card__title">Estimated arrival: <span style="color:var(--brand-success)">2 min</span></p>
            <p class="ms-card__meta">Live chat will be available after request</p>
          </div>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-action="confirm-assist" data-next-stage="5">Confirm Request</button>
      </div>`,
    7: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({})}
        <div class="ms-banner ms-banner--warn"><span aria-hidden="true">⚠</span><span><strong>Elevator A unavailable.</strong> A new step-free route is ready.</span></div>
        <div class="ms-map-slot">${renderRerouteSplitMap()}</div>
        <div class="ms-card">
          <p class="ms-card__title">A new step-free route is ready</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="9">Use new route</button>
          <div class="ms-links" style="padding-top:0.15rem">
            <button type="button" class="ms-link" data-next-stage="8">See route options</button>
            <button type="button" class="ms-link ms-link--muted" data-next-stage="17">Dismiss</button>
          </div>
        </div>
      </div>`,
    8: `
      <div class="ms-screen" style="padding-bottom:0">
        ${msTopBar({})}
        ${berriHero({})}
        <div class="ms-map-slot">${renderHeadingElevBMap(false)}</div>
        <div class="ms-bottom-sheet">
          <div class="ms-bottom-sheet__handle" aria-hidden="true"></div>
          <p class="ms-card__title" style="margin:0 0 0.65rem">Alternative routes</p>
          <button type="button" class="ms-radio-card ${appState.altRoute === "b" ? "selected" : ""}" data-action="select-alt-route" data-value="b">
            <span class="ms-radio-dot" aria-hidden="true"></span>
            <span style="flex:1">
              <span class="ms-card__title" style="font-size:0.95rem">Via Elevator B <span class="ms-chip-success">Shortest</span></span>
              <span class="ms-card__meta">Currently selected · 50 m</span>
            </span>
          </button>
          <button type="button" class="ms-radio-card ${appState.altRoute === "a" ? "selected" : ""}" data-action="select-alt-route" data-value="a">
            <span class="ms-radio-dot" aria-hidden="true"></span>
            <span style="flex:1">
              <span class="ms-card__title" style="font-size:0.95rem">Via Elevator A</span>
              <span class="ms-card__meta">Near front of train · +80 m (+3 min)</span>
            </span>
          </button>
          <button type="button" class="ms-btn ms-btn--primary" data-next-stage="9">Done</button>
        </div>
      </div>`,
    9: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({})}
        <div class="ms-banner ms-banner--ok"><span aria-hidden="true">✓</span><span>Route updated successfully.</span></div>
        <div class="ms-map-slot">${renderHeadingElevBMap(false)}</div>
        <div class="ms-card">
          <p class="ms-card__title">Heading to Elevator B</p>
          <p class="ms-card__meta">1 min remaining · 30 m</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="10">Continue</button>
        </div>
      </div>`,
    10: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({})}
        <div class="ms-map-slot">${renderHeadingElevBMap(true)}</div>
        <div class="ms-card" style="text-align:center">
          <div class="check-lg">✓</div>
          <p class="ms-card__title">You've reached Elevator B</p>
          <p class="ms-card__meta">Continue to platform.</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="12">Continue</button>
          <div class="ms-links">
            <button type="button" class="ms-link ms-link--muted" data-next-stage="0">End navigation</button>
            <button type="button" class="ms-link ms-link--muted" data-action="noop-report">Report issue</button>
          </div>
        </div>
      </div>`,
    11: `
      <div class="ms-screen">
        ${msTopBar({})}
        <header class="ms-hero"><h2 class="ms-hero__title">Live Camera Guidance</h2></header>
        <div class="ms-card">
          <p class="ms-card__label">How this works</p>
          <p class="ms-card__meta" style="color:var(--brand-text)">Open the camera and follow the live arrow until you see the Entrance B label in front of the correct door.</p>
        </div>
        <div class="ms-card ms-card--muted" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
          <div><p class="ms-card__label" style="margin:0">Recommended entrance</p></div>
          <span class="ms-pill" style="margin:0">Entrance B</span>
          <span class="ms-chip-success" style="margin:0;padding:0.35rem 0.5rem;display:inline-flex;align-items:center;gap:0.25rem">✓ Accessible</span>
        </div>
        <p class="ms-card__title" style="margin:0.65rem 0.85rem 0.25rem">Live camera guidance</p>
        <div class="ms-map-slot">${renderLiveCamViewport()}</div>
        <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="17">Start Trip</button>
      </div>`,
    12: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({ sub: 'B2 · <span style="color:var(--brand-success)">Green Line platform</span>' })}
        <div class="ms-map-slot">${renderBoardingPlatformMap()}</div>
        <div class="ms-card">
          <p class="ms-card__label">Next step</p>
          <p class="ms-card__title">Board Green Line (Dir. Angrignon)</p>
          <p class="ms-card__meta">Ride 3 stops to McGill station.</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="13">Board train</button>
          <div class="ms-links">
            <button type="button" class="ms-link" data-next-stage="0">End navigation</button>
            <button type="button" class="ms-link" data-action="noop-report">Report issue</button>
          </div>
        </div>
      </div>`,
    13: `
      <div class="ms-screen">
        ${msTopBar({})}
        <header class="ms-hero">
          <h2 class="ms-hero__title">On Green Line</h2>
          <p class="ms-hero__sub">Towards Angrignon</p>
        </header>
        ${renderTrainTimeline()}
        <div style="text-align:center;margin:0.5rem 0 0.75rem"><button type="button" class="ms-link" data-next-stage="0">End navigation</button></div>
      </div>`,
    14: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${mcGillHero("McGill", "Arrived at McGill", "Platform · To Street Exit")}
        <div class="ms-map-slot">${renderMcGillPlatformMap()}</div>
        <div class="ms-card">
          <p class="ms-card__label">Next step</p>
          <p class="ms-card__title" style="font-size:0.92rem">Take Elevator 1 to Concourse. Go straight 40 m from train doors.</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="15">Start exit guidance</button>
          <div class="ms-links">
            <button type="button" class="ms-link ms-link--muted" data-next-stage="0">End navigation</button>
            <button type="button" class="ms-link ms-link--muted" data-action="noop-report">Report issue</button>
          </div>
        </div>
      </div>`,
    15: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${mcGillHero("McGill", "Reached B1", "B1 · Find accessible exit")}
        <div class="ms-map-slot">${renderMcGillConcourseMap()}</div>
        <div class="ms-card">
          <p class="ms-card__label">Next step</p>
          <p class="ms-card__title">Head to Accessible Exit A. About 60 m ahead.</p>
          <div class="ms-links" style="justify-content:center;padding-bottom:0.25rem">
            <button type="button" class="ms-link ms-link--muted" data-next-stage="0">End navigation</button>
            <button type="button" class="ms-link ms-link--muted" data-action="noop-report">Report issue</button>
          </div>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-next-stage="16">Continue</button>
      </div>`,
    16: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${mcGillHero("McGill Station", "Exit A reached", "Street Level · Exit A reached")}
        <div class="ms-map-slot">${renderMcGillStreetMap()}</div>
        <div class="ms-card" style="text-align:center">
          <div class="check-lg">✓</div>
          <p class="ms-card__title">Trip complete. You've reached the University St exit.</p>
          <button type="button" class="ms-btn ms-btn--primary" style="background:var(--brand-text);color:var(--brand-bg)" data-next-stage="19">Done</button>
          <div style="text-align:center;margin-top:0.5rem"><button type="button" class="ms-link" data-action="noop-outdoor">Continue outdoor navigation</button></div>
        </div>
      </div>`,
    17: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({})}
        <div class="ms-map-slot">${renderIndoorSimpleMap()}</div>
        <div class="ms-card ms-card--muted">
          <p class="ms-card__label">Next step</p>
          <p class="ms-card__title">Go straight 50 m, then take Elevator B</p>
          <p class="ms-card__meta">Step-free access confirmed</p>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-next-stage="18">Use this route</button>
        <div style="text-align:center;margin-bottom:0.5rem"><button type="button" class="ms-link" data-next-stage="8">Alternative routes</button></div>
      </div>`,
    18: `
      <div class="ms-screen">
        ${msTopBar({})}
        ${berriHero({ sub: "Concourse · Live facility map" })}
        <div class="filter-row" style="margin:0 0.65rem 0.35rem">
          <button class="filter-pill ${appState.elevatorFilter === "all" ? "active" : ""}" data-action="filter" data-value="all" type="button">All</button>
          <button class="filter-pill ${appState.elevatorFilter === "available" ? "active" : ""}" data-action="filter" data-value="available" type="button">Available</button>
          <button class="filter-pill ${appState.elevatorFilter === "out" ? "active" : ""}" data-action="filter" data-value="out" type="button">Out of service</button>
        </div>
        <div class="ms-map-slot">${renderElevatorStatusMap()}</div>
        <div class="ms-card" style="padding:0.5rem 0.65rem"><div class="status-list">${statusItems}</div></div>
        <button type="button" class="ms-btn ms-btn--outline" data-next-stage="7">View disruption scenario</button>
      </div>`,
    19: `
      <div class="ms-screen">
        ${msTopBar({})}
        <header class="ms-hero">
          <h2 class="ms-hero__title">Trip summary</h2>
          <p class="ms-hero__sub">Outdoor continuity & feedback</p>
        </header>
        <div class="feature-stack">
          <button class="feature-item ${appState.selectedFeature === "Indoor-to-Outdoor Seam" ? "active" : ""}" data-action="feature" data-value="Indoor-to-Outdoor Seam" type="button">Indoor-to-Outdoor Seam</button>
          <button class="feature-item ${appState.selectedFeature === "Environmental Adaptation" ? "active" : ""}" data-action="feature" data-value="Environmental Adaptation" type="button">Environmental Adaptation</button>
          <button class="feature-item ${appState.selectedFeature === "Street View" ? "active" : ""}" data-action="feature" data-value="Street View" type="button">Street View</button>
          <button class="feature-item ${appState.selectedFeature === "Accessible Restroom Radar" ? "active" : ""}" data-action="feature" data-value="Accessible Restroom Radar" type="button">Accessible Restroom Radar</button>
        </div>
        <div class="ms-card">
          <p class="ms-card__label">How was the exit experience?</p>
          <div class="feedback-row">
            <button class="pill ${appState.destinationFeedback === "good" ? "selected" : ""}" data-action="feedback" data-value="good" type="button">Working fine</button>
            <button class="pill ${appState.destinationFeedback === "issue" ? "selected" : ""}" data-action="feedback" data-value="issue" type="button">Issue reported</button>
          </div>
        </div>
        <button type="button" class="ms-btn ms-btn--primary" data-next-stage="0">Back to Home</button>
      </div>`,
  };
  return templates[stage];
}

function setStage(stage, moveFocus) {
  currentStage = stage;
  if (stage !== 4) {
    appState.callModalOpen = false;
  }
  const meta = stageMeta[stage];
  phoneTitle.textContent = meta.title;
  phoneContent.innerHTML = getStageTemplate(stage);
  stageIndicator.textContent = `Screen ${stage + 1} of ${totalStages}`;
  prevStageButton.disabled = stage === 0;
  nextStageButton.disabled = stage === totalStages - 1;

  stageTabs.forEach((tab) => {
    const tabStage = Number(tab.dataset.stage);
    const isActive = tabStage === stage;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-current", isActive ? "page" : "false");
  });

  if (moveFocus) {
    const activeTab = document.querySelector(`.stage-tab[data-stage="${stage}"]`);
    activeTab?.focus();
  }
}

stageTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setStage(Number(tab.dataset.stage), false);
  });
});

phoneContent.addEventListener("click", (event) => {
  const raw = event.target;
  if (!(raw instanceof Element)) {
    return;
  }
  const target = raw.closest("[data-action], [data-next-stage]");
  if (!target || !phoneContent.contains(target)) {
    return;
  }
  const action = target.getAttribute("data-action");
  if (action === "back-home") {
    setStage(0, true);
    return;
  }
  if (action === "go-profile") {
    setStage(2, true);
    return;
  }
  if (action === "icon-map") {
    setStage(0, true);
    return;
  }
  if (action === "confirm-location") {
    setStage(0, true);
    return;
  }
  if (action === "deny-location") {
    setStage(0, true);
    return;
  }
  if (action === "travel-mode") {
    const value = target.getAttribute("data-value");
    if (value === "wheelchair" || value === "low") {
      appState.travelMode = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "save-profile") {
    setStage(0, true);
    return;
  }
  if (action === "toggle-call-modal") {
    appState.callModalOpen = !appState.callModalOpen;
    setStage(currentStage, false);
    return;
  }
  if (action === "select-alt-route") {
    const value = target.getAttribute("data-value");
    if (value === "a" || value === "b") {
      appState.altRoute = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "confirm-assist") {
    setStage(5, true);
    return;
  }
  if (action === "toggle-avoid") {
    appState.avoidSlippery = !appState.avoidSlippery;
    setStage(currentStage, false);
    return;
  }
  if (action === "toggle-haptic") {
    appState.haptic = !appState.haptic;
    setStage(currentStage, false);
    return;
  }
  if (action === "entrance") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.selectedEntrance = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "assistance-entrance") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.assistanceEntrance = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "send-chat") {
    const input = document.getElementById("chat-input");
    if (input instanceof HTMLInputElement && input.value.trim()) {
      appState.chat.push(input.value.trim());
      appState.chat.push("Got it — I’m on my way to Entrance B.");
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "door") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.selectedDoor = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "nav-mode") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.navMode = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "filter") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.elevatorFilter = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "to-reroute") {
    appState.rerouting = true;
    setStage(7, true);
    return;
  }
  if (action === "complete-reroute") {
    appState.rerouting = false;
    setStage(9, true);
    return;
  }
  if (action === "preference") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.routePreference = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "feature") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.selectedFeature = value;
      setStage(currentStage, false);
    }
    return;
  }
  if (action === "feedback") {
    const value = target.getAttribute("data-value");
    if (value) {
      appState.destinationFeedback = value;
      setStage(currentStage, false);
    }
    return;
  }
  const next = target.getAttribute("data-next-stage");
  if (next !== null) {
    setStage(Number(next), true);
  }
});

phoneContent.addEventListener("input", (event) => {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.getAttribute("data-action") === "intensity") {
    appState.intensity = Number(target.value);
    return;
  }
  if (target instanceof HTMLTextAreaElement && target.getAttribute("data-action") === "assist-note") {
    appState.assistanceNote = target.value;
  }
});

phoneContent.addEventListener("change", (event) => {
  const target = event.target;
  if (target instanceof HTMLSelectElement && target.getAttribute("data-action") === "assist-type") {
    appState.assistanceType = target.value;
  }
});

prevStageButton.addEventListener("click", () => {
  if (currentStage > 0) {
    setStage(currentStage - 1, true);
  }
});

nextStageButton.addEventListener("click", () => {
  if (currentStage < totalStages - 1) {
    setStage(currentStage + 1, true);
  }
});

setStage(0, false);
