// The buyer page: the supplier list and the saved comparisons. It exports the page object
// that the site actions wrap.

/**
 * NordThread's supplier page. Comparisons are kept in this browser only.
 */
class BuyerPage {
  static STORAGE_KEY = "nordthread-comparisons-v1";
  static DATA = new URL("./data/suppliers.json", import.meta.url);

  constructor() {
    this.data = null;
    this.saved = [];
  }

  async load() {
    const response = await fetch(BuyerPage.DATA);
    if (!response.ok) {
      throw new Error(`Could not load suppliers (${response.status}).`);
    }
    this.data = await response.json();
    this.saved = BuyerPage.readSaved();
    this.render();
    document.querySelector("#saved-list").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-remove]");
      if (button) {
        this.removeComparison(button.dataset.remove);
      }
    });
  }

  static readSaved() {
    try {
      const list = JSON.parse(localStorage.getItem(BuyerPage.STORAGE_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  persist() {
    try {
      localStorage.setItem(BuyerPage.STORAGE_KEY, JSON.stringify(this.saved));
    } catch {
      // Private mode: keep it for this page only.
    }
  }

  supplierIds() {
    return this.data.suppliers.map((supplier) => supplier.id);
  }

  /**
   * The suppliers, with the site link and the assistant tool for each, and the saved
   * comparisons.
   */
  getState() {
    return {
      buyer: this.data.buyer,
      suppliers: this.data.suppliers.map((supplier) => ({ ...supplier })),
      savedComparisons: this.saved.map((item) => ({ ...item })),
      dataNote: this.data.dataNote,
    };
  }

  /**
   * Save a comparison, the way the assistant does. The visitor can remove it.
   *
   * :param input: title, factories [{supplierId, safetyScore, openIncidents}], recommendation.
   * :return: {ok, id} or {ok: false, reason, field}.
   */
  saveComparison(input) {
    const title = String(input.title || "").trim();
    if (!title) {
      return { ok: false, reason: "The comparison needs a title.", field: "title" };
    }
    const factories = Array.isArray(input.factories) ? input.factories : [];
    if (factories.length < 1) {
      return { ok: false, reason: "Add at least one factory to the comparison.", field: "factories" };
    }
    const seen = new Set();
    for (const item of factories) {
      if (!this.supplierIds().includes(item.supplierId)) {
        return { ok: false, reason: `Unknown supplier ${item.supplierId}.`, field: "factories" };
      }
      if (seen.has(item.supplierId)) {
        return { ok: false, reason: `${item.supplierId} is listed twice.`, field: "factories" };
      }
      seen.add(item.supplierId);
    }
    const entry = {
      id: `CMP-${(this.saved.length + 1).toString().padStart(3, "0")}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      title: title.slice(0, 80),
      savedAt: new Date().toISOString(),
      factories: factories.map((item) => ({
        supplierId: item.supplierId,
        name: this.data.suppliers.find((supplier) => supplier.id === item.supplierId).name,
        safetyScore: item.safetyScore,
        openIncidents: item.openIncidents,
      })),
      recommendation: String(input.recommendation || "").slice(0, 400),
    };
    this.saved.push(entry);
    this.persist();
    this.render();
    this.say(`Saved ${entry.id}.`);
    return { ok: true, id: entry.id, saved: entry, note: "Saved in this browser. The visitor can remove it on the page." };
  }

  removeComparison(id) {
    const before = this.saved.length;
    this.saved = this.saved.filter((item) => item.id !== id);
    if (this.saved.length === before) {
      return { ok: false, reason: `There is no comparison ${id}.` };
    }
    this.persist();
    this.render();
    this.say(`Removed ${id}.`);
    return { ok: true };
  }

  say(text) {
    document.querySelector("#buyer-message").textContent = text;
  }

  render() {
    const list = document.querySelector("#supplier-list");
    list.replaceChildren();
    for (const supplier of this.data.suppliers) {
      const li = document.createElement("li");
      li.className = "card";
      const name = document.createElement("a");
      name.href = supplier.site;
      name.textContent = supplier.name;
      name.className = "card-title";
      const meta = document.createElement("div");
      meta.className = "muted small";
      meta.textContent = `${supplier.location} · ${supplier.products}`;
      const tip = document.createElement("div");
      tip.className = "small";
      tip.textContent = "Has its own SafeFloor assistant. Score and incidents come from it, live.";
      li.append(name, meta, tip);
      list.append(li);
    }
    const saved = document.querySelector("#saved-list");
    saved.replaceChildren();
    if (!this.saved.length) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "Nothing saved yet. Ask the assistant to save a comparison.";
      saved.append(li);
    }
    for (const item of this.saved) {
      const li = document.createElement("li");
      li.className = "card";
      const title = document.createElement("div");
      title.className = "card-title";
      title.textContent = `${item.id} · ${item.title}`;
      const rows = document.createElement("div");
      rows.className = "small";
      rows.textContent = item.factories.map((factory) => `${factory.name}: score ${factory.safetyScore ?? "?"}, ${factory.openIncidents ?? "?"} open`).join(" | ");
      const rec = document.createElement("div");
      rec.textContent = item.recommendation;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "secondary";
      remove.dataset.remove = item.id;
      remove.textContent = "Remove";
      li.append(title, rows, rec, remove);
      saved.append(li);
    }
  }
}

export const App = { page: new BuyerPage() };
if (typeof window !== "undefined") {
  await App.page.load();
}
