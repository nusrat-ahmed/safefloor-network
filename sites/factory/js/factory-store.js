// SafeFloor factory data and safety rules. The page, the site actions and the action
// bridge all use this one class, so the score and the rules are the same everywhere.
// It reads the page from nowhere: it loads the factory's own data files.

/**
 * One factory's safety data: its profile, the incidents found on its CCTV footage, the
 * score those give, and the rules for resolving and sharing them.
 */
export class FactoryStore {
  /** Points taken off 100 for each open incident, by severity. */
  static PENALTY = { high: 15, medium: 8, low: 3 };

  /** Readable names for incident types. */
  static TYPE_LABELS = {
    exit_route_blocked: "Fire exit walkway blocked",
    exit_blocked: "Exit blocked",
    overcrowding: "Overcrowding",
    restricted_zone: "Entry into machine safety zone",
    missing_ppe: "Missing safety gear",
  };

  /** The folder with the data files, next to this module's folder. */
  static DATA = new URL("../data/", import.meta.url);

  /**
   * Load the factory's data files into a fresh store.
   *
   * :return: A promise of the store.
   */
  static async load() {
    const [factory, incidents] = await Promise.all([
      FactoryStore.fetchJson("factory.json"),
      FactoryStore.fetchJson("incidents.json"),
    ]);
    return new FactoryStore(factory, incidents);
  }

  /**
   * Fetch one data file.
   *
   * :param name: The file name in data/.
   * :return: A promise of the parsed JSON.
   */
  static async fetchJson(name) {
    const response = await fetch(new URL(name, FactoryStore.DATA));
    if (!response.ok) {
      throw new Error(`Could not load ${name} (${response.status}).`);
    }
    return response.json();
  }

  /**
   * :param factory: The factory profile.
   * :param incidents: The incident list.
   */
  constructor(factory, incidents) {
    this.factory = structuredClone(factory);
    this.incidents = structuredClone(incidents);
    this.version = 0;
  }

  /** :return: The ids of every incident, for schemas. */
  incidentIds() {
    return this.incidents.map((incident) => incident.id);
  }

  /** :return: The incidents that are still open. */
  openIncidents() {
    return this.incidents.filter((incident) => !incident.resolved);
  }

  /** :return: Today's safety score, 0 to 100. */
  score() {
    let score = 100;
    for (const incident of this.openIncidents()) {
      score -= FactoryStore.PENALTY[incident.severity] || 0;
    }
    return Math.max(0, score);
  }

  /** :return: A word for the score. */
  scoreBand() {
    const score = this.score();
    if (score >= 85) {
      return "good";
    }
    if (score >= 70) {
      return "needs attention";
    }
    return "poor";
  }

  /** :return: The open incidents counted by severity. */
  openCounts() {
    const counts = { high: 0, medium: 0, low: 0 };
    for (const incident of this.openIncidents()) {
      counts[incident.severity] = (counts[incident.severity] || 0) + 1;
    }
    return counts;
  }

  /**
   * One incident in plain, readable form.
   *
   * :param incident: The stored incident.
   * :return: A copy with a readable type.
   */
  describe(incident) {
    return {
      id: incident.id,
      type: incident.type,
      typeLabel: FactoryStore.TYPE_LABELS[incident.type] || incident.type,
      zone: incident.zone,
      time: incident.time,
      videoSecond: incident.videoSecond,
      severity: incident.severity,
      status: incident.resolved ? "resolved" : "open",
      note: incident.note,
      source: incident.source || "",
    };
  }

  /**
   * The facts anyone may see: the same facts the public part of the page shows. No
   * incident details, no video and nothing about any worker.
   *
   * :return: The public profile.
   */
  publicProfile() {
    const open = this.openIncidents();
    return {
      factory: this.factory.name,
      location: this.factory.location,
      workers: this.factory.workers,
      products: this.factory.products,
      certifications: this.factory.certifications,
      safetyScore: this.score(),
      scoreBand: this.scoreBand(),
      scoreRule: "100 minus 15 for each open high, 8 for each open medium and 3 for each open low incident.",
      openIncidents: open.length,
      openBySeverity: this.openCounts(),
      openIncidentTypes: [...new Set(open.map((incident) => FactoryStore.TYPE_LABELS[incident.type] || incident.type))],
      totalIncidentsToday: this.incidents.length,
      detection: this.factory.detection,
      publicNotice: this.factory.publicNotice || "",
      detailedReport: "Incident details are shared only when the factory manager approves it.",
      pageUrl: this.factory.pageUrl,
      dataNote: this.factory.dataNote,
    };
  }

  /**
   * Today's detailed safety report, which the manager may agree to share.
   *
   * :return: The report.
   */
  report() {
    return {
      factory: this.factory.name,
      date: this.factory.date,
      safetyScore: this.score(),
      scoreBand: this.scoreBand(),
      camera: this.factory.camera,
      detection: this.factory.detection,
      incidents: this.incidents.map((incident) => this.describe(incident)),
      excludes: "No video, no images and no information about any worker.",
      dataNote: this.factory.dataNote,
    };
  }

  /**
   * Check whether an incident can be marked resolved, changing nothing.
   *
   * :param incidentId: The incident's id.
   * :param expectedVersion: The version the caller last read, or undefined.
   * :return: {ok: true, incident} or {ok: false, reason, field}.
   */
  checkResolve(incidentId, expectedVersion) {
    const incident = this.incidents.find((item) => item.id === incidentId);
    if (!incident) {
      return { ok: false, reason: `There is no incident ${incidentId}.`, field: "incidentId" };
    }
    if (incident.resolved) {
      return { ok: false, reason: `${incidentId} is already resolved.`, field: "incidentId" };
    }
    if (expectedVersion !== undefined && expectedVersion !== this.version) {
      return { ok: false, reason: "The incident list changed since it was read. Read it again.", field: "expectedVersion" };
    }
    return { ok: true, incident: this.describe(incident) };
  }

  /**
   * Mark an incident resolved, after the check passes.
   *
   * :param incidentId: The incident's id.
   * :param expectedVersion: The version the caller last read, or undefined.
   * :return: The new score and version, or the check's refusal.
   */
  resolve(incidentId, expectedVersion) {
    const check = this.checkResolve(incidentId, expectedVersion);
    if (!check.ok) {
      return check;
    }
    this.incidents.find((item) => item.id === incidentId).resolved = true;
    this.version += 1;
    return {
      ok: true,
      incidentId: incidentId,
      safetyScore: this.score(),
      openIncidents: this.openIncidents().length,
      version: this.version,
    };
  }
}
