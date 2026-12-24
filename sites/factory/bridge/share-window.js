// The detailed safety report, shared with a buyer's site only when the factory manager
// approves it in this window. bridge-actions.js registers it.
import { FactoryStore } from "../js/factory-store.js";
import { SITE_CONFIG } from "../js/config.js";

/**
 * Shows the factory manager exactly what would be shared, and who asked, and returns the
 * report only on "Share this report".
 */
export class ShareWindow {
  /** The buyer site, the only site allowed to ask. Never "*". */
  static CALLERS = [SITE_CONFIG.buyerOrigin];

  static definition() {
    return {
      name: "share_safety_report",
      description: "Ask the factory manager to share today's detailed safety report with the asking buyer. Call it only when the buyer asks for the detailed report or incident details, once. A SafeFloor window opens on this factory's site, where the factory manager sees the report and picks Share or Don't share. It returns only once they decide: with ok true, the report (score, incidents with type, zone, time, severity and status; no video and nothing about any worker) and its reference; with ok false, the reason, such as the manager declining. Never ask anyone for names or contact details.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: ShareWindow.CALLERS,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["report", "purpose"],
        properties: {
          report: {
            type: "string",
            enum: ["today"],
            description: "Which report: today's.",
          },
          purpose: {
            type: "string",
            enum: ["supplier_safety_review", "audit_follow_up", "order_decision"],
            description: "Why the buyer wants it.",
          },
        },
      },
      execute: ShareWindow.start,
    };
  }

  static async start(args, context) {
    const store = await FactoryStore.load();
    const state = {
      store: store,
      report: store.report(),
      purpose: args.purpose,
      caller: ShareWindow.hostOf(context?.callerOrigin),
      done: false,
    };
    return new Promise(ShareWindow.show.bind(null, state));
  }

  static show(state, resolve) {
    state.resolve = resolve;
    document.title = `Share safety report? · ${state.report.factory}`;
    // The Astryx theme tokens apply under data-astryx-theme, then the site's own styles.
    document.documentElement.setAttribute("data-astryx-theme", "neutral");
    for (const file of ["../astryx/fonts.css", "../astryx/theme.css", "../styles.css", "../brand.css"]) {
      const sheet = document.createElement("link");
      sheet.rel = "stylesheet";
      sheet.href = new URL(file, import.meta.url).href;
      document.head.append(sheet);
    }

    const header = document.createElement("header");
    header.className = "topbar";
    header.append(
      ShareWindow.element("div", "SafeFloor · " + state.report.factory, "brand"),
      ShareWindow.element("p", "You are now: Factory Manager (demo persona)", "persona switch"),
    );
    const box = ShareWindow.element("main", "", "wrap");
    const intro = ShareWindow.element("section", "", "panel");
    intro.append(
      ShareWindow.element("h1", "Share today's safety report?"),
      ShareWindow.element("p", `The assistant on ${state.caller} asks for this factory's detailed safety report. Purpose given: ${ShareWindow.purposeLabel(state.purpose)}.`),
      ShareWindow.element("p", "Check what would be shared below. Nothing is sent unless you pick Share this report.", "muted"),
    );
    box.append(intro, ShareWindow.preview(state), ShareWindow.buttons(state, box));
    document.body.replaceChildren(header, box);
    box.querySelector("button").focus();
  }

  static preview(state) {
    const report = state.report;
    const card = ShareWindow.element("section", "", "panel");
    card.setAttribute("aria-label", "What would be shared");
    card.append(
      ShareWindow.element("h2", "What would be shared"),
      ShareWindow.element("p", `Safety score: ${report.safetyScore} (${report.scoreBand}) · ${report.camera} · ${report.date}`),
    );
    const list = ShareWindow.element("ul", "", "incidents");
    for (const incident of report.incidents) {
      const li = ShareWindow.element("li", "", `incident ${incident.severity}`);
      li.append(
        ShareWindow.element("div", `${incident.id} · ${incident.typeLabel} · ${incident.severity} · ${incident.status}`, "incident-head"),
        ShareWindow.element("div", `${incident.zone} · ${incident.time.slice(11, 16)}`, "muted small"),
      );
      list.append(li);
    }
    card.append(list, ShareWindow.element("p", report.excludes, "muted small"), ShareWindow.element("p", report.dataNote, "demo-note"));
    return card;
  }

  static buttons(state, box) {
    const row = ShareWindow.element("div", "", "row");
    const share = ShareWindow.element("button", "Share this report");
    share.type = "button";
    const decline = ShareWindow.element("button", "Don't share", "secondary");
    decline.type = "button";
    share.addEventListener("click", ShareWindow.approve.bind(null, state, box));
    decline.addEventListener("click", ShareWindow.decline.bind(null, state, box));
    row.append(share, decline);
    return row;
  }

  static approve(state, box) {
    if (state.done) {
      return;
    }
    state.done = true;
    const reference = `RPT-${state.report.factory.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    const done = ShareWindow.element("section", "", "panel");
    done.append(
      ShareWindow.element("h2", "Shared"),
      ShareWindow.element("p", `Report ${reference} goes to the assistant on ${state.caller}. This window closes now.`),
    );
    box.replaceChildren(done);
    state.resolve({
      ok: true,
      reference: reference,
      sharedWith: state.caller,
      report: state.report,
      note: "The factory manager checked and approved this in the factory's own window.",
    });
  }

  static decline(state, box) {
    if (state.done) {
      return;
    }
    state.done = true;
    const done = ShareWindow.element("section", "", "panel");
    done.append(
      ShareWindow.element("h2", "Not shared"),
      ShareWindow.element("p", `Nothing was sent. This window closes now, and the chat on ${state.caller} carries on.`),
    );
    box.replaceChildren(done);
    state.resolve({
      ok: false,
      reason: "The factory manager chose not to share the detailed report. Nothing was shared. The public profile is still available.",
    });
  }

  static purposeLabel(purpose) {
    return {
      supplier_safety_review: "supplier safety review",
      audit_follow_up: "audit follow-up",
      order_decision: "order decision",
    }[purpose] || "not given";
  }

  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  static element(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) {
      element.className = className;
    }
    return element;
  }
}
