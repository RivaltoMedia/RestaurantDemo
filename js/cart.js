/*
  Ember & Oak: cart and pricing logic. No page markup here.

  - Money is always integer cents. Prices are looked up from EO.MENU every time,
    never trusted from storage, the same way a real server would re-price an order.
  - localStorage keeps only item ids, chosen option ids, quantities, notes and the
    pickup/delivery choice. No names, phone numbers, addresses or payment details.
*/
window.EO = window.EO || {};

(function () {
  "use strict";
  var KEY = "ember-oak-cart-v1";
  var MAX_QTY = 20;
  var listeners = [];

  var byId = {};
  EO.MENU.forEach(function (item) { byId[item.id] = item; });
  EO.itemById = function (id) { return byId[id] || null; };

  EO.money = function (cents) {
    var neg = cents < 0;
    cents = Math.abs(Math.round(cents));
    var s = "$" + Math.floor(cents / 100) + "." + String(cents % 100).padStart(2, "0");
    return neg ? "-" + s : s;
  };

  // The option groups of an item, resolved to their definitions.
  EO.groupsFor = function (item) {
    return (item.groups || []).map(function (gid) {
      var g = EO.GROUPS[gid];
      return g ? Object.assign({ id: gid }, g) : null;
    }).filter(Boolean);
  };

  // Default choices: preselected "single" options, nothing else.
  EO.defaultChoices = function (item) {
    var c = {};
    EO.groupsFor(item).forEach(function (g) {
      c[g.id] = g.type === "single" && g.default ? [g.default] : [];
    });
    return c;
  };

  // True if the item can be added without the customer choosing anything.
  EO.needsChoices = function (item) {
    return EO.groupsFor(item).some(function (g) { return g.type === "single" && g.required && !g.default; });
  };

  // Returns a list of { group, message } for choices that break the rules.
  EO.validateChoices = function (item, choices) {
    var errors = [];
    EO.groupsFor(item).forEach(function (g) {
      var picked = (choices && choices[g.id]) || [];
      var valid = picked.filter(function (oid) { return g.options.some(function (o) { return o.id === oid; }); });
      if (g.type === "single" && g.required && valid.length !== 1) {
        errors.push({ group: g.id, message: "Choose a " + g.label.toLowerCase() + "." });
      } else if (g.type === "single" && valid.length > 1) {
        errors.push({ group: g.id, message: "Choose only one " + g.label.toLowerCase() + "." });
      } else if (g.max && valid.length > g.max) {
        errors.push({ group: g.id, message: "Choose up to " + g.max + "." });
      }
    });
    return errors;
  };

  // Keeps only known groups/options, so stale storage can't break pricing.
  function cleanChoices(item, choices) {
    var out = {};
    EO.groupsFor(item).forEach(function (g) {
      var picked = (choices && choices[g.id]) || [];
      out[g.id] = picked.filter(function (oid, i) {
        return picked.indexOf(oid) === i && g.options.some(function (o) { return o.id === oid; });
      });
      if (g.type === "single") out[g.id] = out[g.id].slice(0, 1);
      if (g.type === "single" && !out[g.id].length && g.default) out[g.id] = [g.default];
    });
    return out;
  }

  EO.unitPrice = function (item, choices) {
    var cents = item.price;
    EO.groupsFor(item).forEach(function (g) {
      ((choices && choices[g.id]) || []).forEach(function (oid) {
        var o = g.options.filter(function (x) { return x.id === oid; })[0];
        if (o && o.price) cents += o.price;
      });
    });
    return cents;
  };

  // Human-readable choice lines for the cart, leaving out unremarkable defaults.
  EO.describeChoices = function (item, choices) {
    var parts = [];
    EO.groupsFor(item).forEach(function (g) {
      ((choices && choices[g.id]) || []).forEach(function (oid) {
        if (g.type === "single" && !g.required && oid === g.default) return;
        var o = g.options.filter(function (x) { return x.id === oid; })[0];
        if (!o) return;
        var label = (g.type === "single" && g.required ? g.label + ": " : "") + o.label;
        parts.push(o.price ? label + " (+" + EO.money(o.price) + ")" : label);
      });
    });
    return parts;
  };

  function lineKey(id, choices, note) {
    var keys = Object.keys(choices).sort();
    return id + "|" + keys.map(function (k) { return k + ":" + choices[k].slice().sort().join(","); }).join(";") + "|" + (note || "").trim().toLowerCase();
  }

  function uid() { return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var state = load();

  function blank() { return { lines: [], mode: "pickup", when: "asap" }; }

  function load() {
    var s = blank();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && Array.isArray(raw.lines)) {
        s.mode = raw.mode === "delivery" ? "delivery" : "pickup";
        s.when = typeof raw.when === "string" ? raw.when : "asap";
        raw.lines.forEach(function (l) {
          var item = byId[l && l.id];
          var qty = Math.min(MAX_QTY, Math.max(1, parseInt(l.qty, 10) || 1));
          if (!item) return;
          var choices = cleanChoices(item, l.choices);
          if (EO.validateChoices(item, choices).length) return;
          s.lines.push({ uid: l.uid || uid(), id: item.id, qty: qty, choices: choices, note: String(l.note || "").slice(0, 140) });
        });
      }
    } catch (e) { /* storage blocked or corrupt: start empty */ }
    return s;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        lines: state.lines.map(function (l) { return { uid: l.uid, id: l.id, qty: l.qty, choices: l.choices, note: l.note }; }),
        mode: state.mode, when: state.when
      }));
    } catch (e) { /* private mode: the cart still works for this page */ }
  }

  function emit(reason) {
    save();
    listeners.forEach(function (fn) { fn(reason); });
  }

  // Another tab changed the cart: reload it.
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { state = load(); listeners.forEach(function (fn) { fn("sync"); }); }
  });

  EO.cart = {
    onChange: function (fn) { listeners.push(fn); },
    lines: function () {
      return state.lines.map(function (l) {
        var item = byId[l.id];
        var unit = EO.unitPrice(item, l.choices);
        return { uid: l.uid, id: l.id, item: item, qty: l.qty, choices: l.choices, note: l.note,
          unit: unit, total: unit * l.qty, details: EO.describeChoices(item, l.choices), available: item.available };
      });
    },
    line: function (uidValue) {
      return this.lines().filter(function (l) { return l.uid === uidValue; })[0] || null;
    },
    count: function () { return state.lines.reduce(function (n, l) { return n + l.qty; }, 0); },
    subtotal: function () { return this.lines().reduce(function (n, l) { return n + l.total; }, 0); },
    hasUnavailable: function () { return this.lines().some(function (l) { return !l.available; }); },

    // Adds an item. Identical items (same choices and note) are combined.
    add: function (id, qty, choices, note) {
      var item = byId[id];
      if (!item || !item.available) return { ok: false, errors: [{ message: "This item is not available right now." }] };
      choices = cleanChoices(item, choices || EO.defaultChoices(item));
      var errors = EO.validateChoices(item, choices);
      if (errors.length) return { ok: false, errors: errors };
      note = String(note || "").trim().slice(0, 140);
      qty = Math.min(MAX_QTY, Math.max(1, parseInt(qty, 10) || 1));
      var key = lineKey(id, choices, note);
      var same = state.lines.filter(function (l) { return lineKey(l.id, l.choices, l.note) === key; })[0];
      if (same) same.qty = Math.min(MAX_QTY, same.qty + qty);
      else state.lines.push({ uid: uid(), id: id, qty: qty, choices: choices, note: note });
      emit("add");
      return { ok: true };
    },

    // Replaces an existing line after editing it in the item dialog.
    update: function (uidValue, qty, choices, note) {
      var line = state.lines.filter(function (l) { return l.uid === uidValue; })[0];
      if (!line) return { ok: false, errors: [{ message: "That item is no longer in your order." }] };
      var item = byId[line.id];
      choices = cleanChoices(item, choices);
      var errors = EO.validateChoices(item, choices);
      if (errors.length) return { ok: false, errors: errors };
      line.qty = Math.min(MAX_QTY, Math.max(1, parseInt(qty, 10) || 1));
      line.choices = choices;
      line.note = String(note || "").trim().slice(0, 140);
      // If the edit made it identical to another line, combine them.
      var key = lineKey(line.id, line.choices, line.note);
      var twin = state.lines.filter(function (l) { return l !== line && lineKey(l.id, l.choices, l.note) === key; })[0];
      if (twin) { twin.qty = Math.min(MAX_QTY, twin.qty + line.qty); state.lines.splice(state.lines.indexOf(line), 1); }
      emit("update");
      return { ok: true };
    },

    setQty: function (uidValue, qty) {
      var line = state.lines.filter(function (l) { return l.uid === uidValue; })[0];
      if (!line) return;
      qty = parseInt(qty, 10) || 0;
      if (qty <= 0) state.lines.splice(state.lines.indexOf(line), 1);
      else line.qty = Math.min(MAX_QTY, qty);
      emit("qty");
    },
    remove: function (uidValue) { this.setQty(uidValue, 0); },
    clear: function () { state.lines = []; emit("clear"); },

    mode: function () { return state.mode; },
    setMode: function (m) { state.mode = m === "delivery" ? "delivery" : "pickup"; emit("mode"); },
    when: function () { return state.when; },
    setWhen: function (w) { state.when = w || "asap"; emit("when"); },

    // Totals for checkout. tipRate is a fraction (0.18). All values in cents.
    totals: function (tipRate) {
      var o = EO.CONFIG.ordering;
      var subtotal = this.subtotal();
      var delivery = state.mode === "delivery" && subtotal > 0 ? o.delivery.feeCents : 0;
      var tax = Math.round(subtotal * o.taxRate);
      var tip = Math.round(subtotal * (tipRate || 0));
      var short = state.mode === "delivery" ? Math.max(0, o.delivery.minimumCents - subtotal) : 0;
      return { subtotal: subtotal, tax: tax, delivery: delivery, tip: tip, total: subtotal + tax + delivery + tip, belowMinimumBy: short };
    },
    MAX_QTY: MAX_QTY
  };

  EO.MAX_QTY = MAX_QTY;
})();
