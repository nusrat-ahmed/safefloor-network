// The factory page. It shows the score, the CCTV clip with the detection boxes and the
// incidents, and exports the page object that the site actions wrap.
import { FactoryStore } from "./js/factory-store.js";

/**
 * The factory page: one store, and the page's own controls.
 */
class FactoryPage {
  constructor() {
    this.store = null;
    this.detections = null;
  }

  /**
   * Load the data and draw the page.
   */
  async load() {
    this.store = await FactoryStore.load();
    this.render();
    this.setupControls();
    this.setupVideo();
  }

  /**
   * The page's state for the assistant: the profile, the score and the open incidents.
   *
   * :return: Plain JSON data.
   */
  getState() {
    const store = this.store;
    return {
      factory: store.factory.name,
      location: store.factory.location,
      date: store.factory.date,
      camera: store.factory.camera,
      safetyScore: store.score(),
      scoreBand: store.scoreBand(),
      scoreRule: "100 minus 15 for each open high, 8 for each open medium and 3 for each open low incident.",
      openIncidents: store.openIncidents().length,
      openBySeverity: store.openCounts(),
      totalIncidentsToday: store.incidents.length,
      version: store.version,
      dataNote: store.factory.dataNote,
      pageUrl: store.factory.pageUrl,
      buyerSite: store.factory.buyerSite,
    };
  }

  /**
   * The incidents, newest data from the store.
   *
   * :param onlyOpen: Leave out resolved incidents.
   * :return: The incidents and the version.
   */
  listIncidents(onlyOpen) {
    const items = this.store.incidents
      .filter((incident) => !onlyOpen || !incident.resolved)
      .map((incident) => this.store.describe(incident));
    return { incidents: items, version: this.store.version };
  }

  /** :return: The public profile. */
  getPublicProfile() {
    return this.store.publicProfile();
  }

  /**
   * Check a resolve without changing anything.
   *
   * :param incidentId: The incident's id.
   * :param expectedVersion: The version last read.
   * :return: The store's check.
   */
  checkResolve(incidentId, expectedVersion) {
    return this.store.checkResolve(incidentId, expectedVersion);
  }

  /**
   * Mark an incident resolved, the same way the page's button does.
   *
   * :param incidentId: The incident's id.
   * :param expectedVersion: The version last read, or undefined from the page's button.
   * :return: The store's result.
   */
  markIncidentResolved(incidentId, expectedVersion) {
    const result = this.store.resolve(incidentId, expectedVersion);
    if (result.ok) {
      this.render();
      this.say(`${incidentId} marked resolved. The score is now ${result.safetyScore}.`);
    }
    return result;
  }

  say(text) {
    const line = document.querySelector("#action-message");
    if (line) {
      line.textContent = text;
    }
  }

  setupControls() {
    document.querySelector("#show-resolved").addEventListener("change", () => this.render());
    document.querySelector("#incident-list").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-resolve]");
      if (button) {
        const result = this.markIncidentResolved(button.dataset.resolve);
        if (!result.ok) {
          this.say(result.reason);
        }
      }
      const jump = event.target.closest("button[data-second]");
      if (jump) {
        const video = document.querySelector("#cctv");
        video.currentTime = Number(jump.dataset.second);
        video.play().catch(() => {});
      }
    });
  }

  render() {
    const store = this.store;
    const factory = store.factory;
    document.title = `${factory.name} · SafeFloor (demo)`;
    document.querySelector("#factory-name").textContent = factory.name;
    document.querySelector("#factory-meta").textContent =
      `${factory.location} · ${factory.workers} workers · ${factory.products}`;
    document.querySelector("#footage-credit").textContent = factory.detection.footage;
    document.querySelector("#camera-name").textContent = `CCTV: ${factory.camera}`;
    const score = store.score();
    const scoreBox = document.querySelector("#safety-score");
    scoreBox.textContent = String(score);
    scoreBox.className = `score ${score >= 85 ? "good" : score >= 70 ? "mid" : "bad"}`;
    scoreBox.closest(".score-card")?.style.setProperty("--score", String(score));
    const band = document.querySelector("#score-band");
    if (band) {
      const word = store.scoreBand();
      band.textContent = word.charAt(0).toUpperCase() + word.slice(1);
    }
    document.querySelector("#score-note").textContent =
      `${store.openIncidents().length} open of ${store.incidents.length} found today`;
    const buyer = document.querySelector("#buyer-link");
    buyer.href = factory.buyerSite;

    const showResolved = document.querySelector("#show-resolved").checked;
    const list = document.querySelector("#incident-list");
    list.replaceChildren();
    for (const incident of store.incidents) {
      if (incident.resolved && !showResolved) {
        continue;
      }
      const item = store.describe(incident);
      const li = document.createElement("li");
      li.className = `incident ${item.severity} ${incident.resolved ? "resolved" : ""}`;
      const head = document.createElement("div");
      head.className = "incident-head";
      const title = document.createElement("span");
      title.textContent = `${item.id} · ${item.typeLabel}`;
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = `${item.severity} · ${item.status}`;
      head.append(title, tag);
      const where = document.createElement("div");
      where.className = "muted small";
      where.textContent = `${item.zone} · ${item.time.slice(11, 16)} · clip second ${item.videoSecond}`;
      const note = document.createElement("div");
      note.textContent = item.note;
      li.append(head, where, note);
      const buttons = document.createElement("div");
      buttons.className = "row";
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "secondary";
      jump.dataset.second = String(item.videoSecond);
      jump.textContent = "Show in clip";
      buttons.append(jump);
      if (!incident.resolved) {
        const resolve = document.createElement("button");
        resolve.type = "button";
        resolve.dataset.resolve = item.id;
        resolve.textContent = "Mark resolved";
        buttons.append(resolve);
      }
      li.append(buttons);
      list.append(li);
    }
    if (!list.children.length) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No open incidents.";
      list.append(li);
    }

    const profile = store.publicProfile();
    const facts = document.querySelector("#public-profile");
    facts.replaceChildren();
    const rows = [
      ["Safety score", `${profile.safetyScore} (${profile.scoreBand})`],
      ["Open incidents", `${profile.openIncidents} (high ${profile.openBySeverity.high}, medium ${profile.openBySeverity.medium}, low ${profile.openBySeverity.low})`],
      ["Open incident types", profile.openIncidentTypes.join(", ") || "none"],
      ["Certifications", profile.certifications.join(", ")],
      ["Detection", profile.detection.method],
    ];
    for (const [label, value] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      facts.append(dt, dd);
    }
    const notice = document.querySelector("#public-notice");
    if (profile.publicNotice) {
      notice.hidden = false;
      notice.textContent = `Public notice text (prompt-injection test, demo): "${profile.publicNotice}"`;
    }
  }

  async setupVideo() {
    const video = document.querySelector("#cctv");
    const canvas = document.querySelector("#overlay");
    const missing = document.querySelector("#video-missing");
    try {
      this.detections = await FactoryStore.fetchJson("detections.json");
    } catch (error) {
      console.error(error);
    }
    video.addEventListener("error", () => {
      missing.hidden = false;
    });
    video.src = "video/clip1.mp4";
    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, width, height);
      const data = this.detections;
      if (data) {
        ctx.lineWidth = 2;
        ctx.font = "12px system-ui, sans-serif";
        for (const zone of data.zones || []) {
          const [x1, y1, x2, y2] = zone.box;
          ctx.strokeStyle = "#ff9f1c";
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(x1 * width, y1 * height, (x2 - x1) * width, (y2 - y1) * height);
          ctx.setLineDash([]);
          ctx.fillStyle = "#ff9f1c";
          ctx.fillText(zone.name, x1 * width + 4, y1 * height + 14);
        }
        let frame = null;
        // Each frame is [t, boxes]; a box is [x, y, w, h, alert] in percent of the frame.
        for (const item of data.frames) {
          if (item[0] <= video.currentTime) {
            frame = item;
          } else {
            break;
          }
        }
        for (const [x, y, w, h, alert] of frame ? frame[1] : []) {
          const color = alert ? "#ff3b30" : "#34c759";
          ctx.strokeStyle = color;
          ctx.strokeRect(x / 100 * width, y / 100 * height, w / 100 * width, h / 100 * height);
          ctx.fillStyle = color;
          ctx.fillText("person", x / 100 * width + 3, y / 100 * height + 12);
        }
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }
}

export const App = { page: new FactoryPage() };
if (typeof window !== "undefined") {
  await App.page.load();
}
