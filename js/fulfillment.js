/*
  Ember & Oak: hours, pickup times and the demo order service.

  EO.hours        open/closed status and labels, from EO.CONFIG.hours
  EO.slots()      illustrative pickup/delivery times for the time picker
  EO.orderService the one place an order leaves the page. In this demo it sends
                  nothing anywhere. A live site replaces submit() with a call to its
                  own server, which re-prices the order, takes payment through the
                  provider (Square, Toast, etc.) and routes it to the kitchen.
*/
window.EO = window.EO || {};

(function () {
  "use strict";
  var C = EO.CONFIG;
  var DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function minutes(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function hoursFor(day) { return C.hours.filter(function (h) { return h.day === day; })[0] || null; }

  function timeLabel(totalMinutes) {
    var h = Math.floor(totalMinutes / 60) % 24, m = totalMinutes % 60;
    var ap = h >= 12 ? "pm" : "am";
    var h12 = h % 12 || 12;
    return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }

  EO.hours = {
    DAY: DAY,
    label: function (h) { return h ? timeLabel(minutes(h.open)) + " – " + timeLabel(minutes(h.close)) : "Closed"; },
    timeLabel: timeLabel,

    // Rows for an hours table, grouping days with the same hours (Mon–Thu, etc.).
    rows: function () {
      var order = [1, 2, 3, 4, 5, 6, 0], rows = [];
      order.forEach(function (d) {
        var h = hoursFor(d), text = EO.hours.label(h), last = rows[rows.length - 1];
        if (last && last.text === text) last.to = d; else rows.push({ from: d, to: d, text: text });
      });
      return rows.map(function (r) {
        var short = function (d) { return DAY[d].slice(0, 3); };
        return { days: r.from === r.to ? DAY[r.from] : short(r.from) + " – " + short(r.to), text: r.text };
      });
    },

    status: function (now) {
      now = now || new Date();
      var h = hoursFor(now.getDay()), m = now.getHours() * 60 + now.getMinutes();
      if (h && m >= minutes(h.open) && m < minutes(h.close)) {
        return { open: true, text: "Open now", detail: "until " + timeLabel(minutes(h.close)) };
      }
      // Find the next opening time.
      for (var i = 0; i < 8; i++) {
        var d = new Date(now); d.setDate(now.getDate() + i);
        var nh = hoursFor(d.getDay());
        if (!nh) continue;
        if (i === 0 && m >= minutes(nh.open)) continue;
        var when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY[d.getDay()];
        return { open: false, text: "Closed now", detail: "opens " + when + " at " + timeLabel(minutes(nh.open)) };
      }
      return { open: false, text: "Closed", detail: "" };
    }
  };

  // Times a customer can pick, as { value: ISO string, label }. Starts at now + prep time,
  // rounds up to the slot size and stops before closing. Covers today and the next open day.
  EO.slots = function (mode, now) {
    now = now || new Date();
    var p = C.ordering.pickup;
    var lead = mode === "delivery" ? C.ordering.delivery.etaMin : p.prepMinutes;
    var out = [], daysWithSlots = 0;
    for (var i = 0; i < 7 && daysWithSlots < 2; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var h = hoursFor(d.getDay());
      if (!h) continue;
      var start = minutes(h.open) + lead;
      var end = minutes(h.close) - p.lastOrderBeforeClose;
      if (i === 0) {
        var earliest = now.getHours() * 60 + now.getMinutes() + lead;
        start = Math.max(start, Math.ceil(earliest / p.slotMinutes) * p.slotMinutes);
      }
      var added = 0;
      for (var t = start; t <= end; t += p.slotMinutes) {
        var at = new Date(d); at.setHours(0, t, 0, 0);
        var dayName = i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAY[d.getDay()];
        out.push({ value: at.toISOString(), label: dayName + ", " + timeLabel(t) });
        added++;
      }
      if (added) daysWithSlots++;
    }
    return out;
  };

  // Can the kitchen take an ASAP order right now?
  EO.asapAvailable = function (now) {
    now = now || new Date();
    var h = hoursFor(now.getDay()), m = now.getHours() * 60 + now.getMinutes();
    return !!h && m >= minutes(h.open) && m <= minutes(h.close) - C.ordering.pickup.lastOrderBeforeClose;
  };

  // Text for the chosen time, e.g. "ASAP, about 20 minutes" or "Today, 6:30 pm".
  EO.whenLabel = function (mode, when) {
    var o = C.ordering;
    if (!when || when === "asap") {
      return mode === "delivery" ? "ASAP, about " + o.delivery.etaMin + "–" + o.delivery.etaMax + " minutes"
        : "ASAP, about " + o.pickup.prepMinutes + " minutes";
    }
    var match = EO.slots(mode).filter(function (s) { return s.value === when; })[0];
    if (match) return match.label;
    var d = new Date(when);
    return isNaN(d) ? "ASAP" : DAY[d.getDay()] + ", " + timeLabel(d.getHours() * 60 + d.getMinutes());
  };

  // A saved time that has passed or no longer exists goes back to ASAP (or the first slot).
  EO.normalizeWhen = function (mode, when) {
    if (when && when !== "asap" && EO.slots(mode).some(function (s) { return s.value === when; })) return when;
    if (EO.asapAvailable()) return "asap";
    var first = EO.slots(mode)[0];
    return first ? first.value : "asap";
  };

  EO.orderService = {
    // order: { mode, when, lines: [{ id, qty, choices, note }], tipRate, customer, address }
    // Demo: waits briefly, then returns a sample reference. Nothing is sent or stored.
    submit: function (order) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve({ ok: true, demo: true, reference: "EO-" + String(Math.floor(1000 + Math.random() * 9000)) });
        }, 900);
      });
    }
  };
})();
