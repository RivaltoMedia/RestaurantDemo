/*
  Ember & Oak: checkout page.
  Pickup or delivery details, contact, tip, order summary and totals, then a demo
  confirmation. Names, phone numbers and addresses stay in the form only: they are
  never saved to storage and never sent anywhere (see EO.orderService in fulfillment.js).
*/
(function () {
  "use strict";
  var root = document.getElementById("checkout-root");
  if (!root) return;
  var C = EO.CONFIG, O = C.ordering, cart = EO.cart, esc = EO.esc, money = EO.money;
  var tipRate = O.defaultTip;
  var submitting = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function field(id, label, opts) {
    opts = opts || {};
    return '<div class="field' + (opts.cls ? " " + opts.cls : "") + '">' +
      '<label for="' + id + '">' + label + (opts.optional ? ' <span class="opt-hint">Optional</span>' : "") + "</label>" +
      (opts.hint ? '<p class="field-hint" id="' + id + '-hint">' + opts.hint + "</p>" : "") +
      '<input id="' + id + '" name="' + id + '" type="' + (opts.type || "text") + '"' +
      (opts.auto ? ' autocomplete="' + opts.auto + '"' : "") + (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : "") +
      (opts.placeholder ? ' placeholder="' + opts.placeholder + '"' : "") + (opts.max ? ' maxlength="' + opts.max + '"' : "") +
      (opts.optional ? "" : " required") + ' aria-describedby="' + (opts.hint ? id + "-hint " : "") + id + '-err">' +
      '<p class="field-err" id="' + id + '-err" hidden></p></div>';
  }

  function render() {
    root.innerHTML =
      '<div class="co-grid">' +
        '<div class="co-main">' +
          '<p class="eyebrow">Online ordering</p><h1>Checkout</h1>' +
          '<p class="demo-note"><strong>Demo checkout.</strong> Everything here works except the last step: no payment is taken and no order reaches a kitchen.</p>' +
          '<div class="err-summary" id="err-summary" role="alert" tabindex="-1" hidden></div>' +
          '<form id="co-form" novalidate>' +
            '<section class="co-step" aria-labelledby="s1"><h2 id="s1"><span class="step-n">1</span>Pickup or delivery</h2>' +
              '<div data-mode-slot></div><div id="mode-panel"></div></section>' +
            '<section class="co-step" aria-labelledby="s2"><h2 id="s2"><span class="step-n">2</span>Your details</h2>' +
              '<p class="field-hint">For the sample order only. Nothing you type is saved or sent.</p>' +
              '<div class="field-row">' +
                field("co-name", "Name for the order", { auto: "off", max: 60, placeholder: "Sample name" }) +
                field("co-phone", "Phone", { type: "tel", auto: "off", inputmode: "tel", max: 20, placeholder: "(555) 555-0123" }) +
              "</div></section>" +
            '<section class="co-step" aria-labelledby="s3"><h2 id="s3"><span class="step-n">3</span>Tip</h2>' +
              '<p class="field-hint">Optional. ' + (C.demo ? "In this demo it only changes the total." : "100% goes to the team.") + "</p>" +
              '<div class="tip-opts" role="radiogroup" aria-labelledby="s3">' + O.tipOptions.map(function (t) {
                return '<label class="tip-opt"><input type="radio" name="tip" value="' + t + '"' + (t === tipRate ? " checked" : "") + ">" +
                  "<span>" + (t ? Math.round(t * 100) + "%" : "No tip") + '<small data-tip-amt="' + t + '"></small></span></label>';
              }).join("") + "</div></section>" +
            '<section class="co-step" aria-labelledby="s4"><h2 id="s4"><span class="step-n">4</span>Payment</h2>' +
              '<div class="pay-demo"><p><strong>No card details needed.</strong> This is a portfolio demo, so there is no payment form. ' +
              "On a live site this step hands off to the restaurant's secure payment provider, and card numbers never touch this website.</p></div></section>" +
            '<div class="co-submit"><button type="submit" class="btn btn-primary btn-block btn-lg" id="co-place">' +
              '<span class="btn-text">Place sample order</span><span class="btn-sum" id="place-total"></span></button>' +
              '<p class="foot-note">By placing a sample order you are only completing a demonstration.</p></div>' +
          "</form>" +
        "</div>" +
        '<aside class="co-summary" aria-labelledby="summary-title"><div class="co-summary-in">' +
          '<div class="sum-head"><h2 id="summary-title">Your order</h2><a class="text-btn" href="menu.html">Add more</a></div>' +
          '<div id="co-lines"></div><dl class="totals" id="co-totals"></dl>' +
        "</div></aside>" +
      "</div>";

    $("#co-form").addEventListener("submit", onSubmit);
    $("#co-form").addEventListener("change", function (e) {
      if (e.target.name === "tip") { tipRate = +e.target.value; renderTotals(); }
      if (e.target.name === "when") {
        var sched = e.target.value === "later";
        var sel = $("#co-time");
        sel.disabled = !sched;
        cart.setWhen(sched ? sel.value : "asap");
      }
      if (e.target.id === "co-time") cart.setWhen(e.target.value);
    });
    $("#co-form").addEventListener("input", function (e) {
      var f = e.target.closest(".field");
      if (f && f.classList.contains("invalid")) clearError(e.target);
    });
    $("#co-lines").addEventListener("click", EO.handleLineClick);
    refresh();
  }

  function modePanel() {
    var m = cart.mode();
    var when = EO.normalizeWhen(m, cart.when());
    if (when !== cart.when()) cart.setWhen(when);
    var slots = EO.slots(m), asap = EO.asapAvailable(), later = when !== "asap";
    var timeBlock =
      '<fieldset class="when"><legend>' + (m === "pickup" ? "Pickup time" : "Delivery time") + "</legend>" +
        '<label class="radio-row"><input type="radio" name="when" value="asap"' + (!later ? " checked" : "") + (asap ? "" : " disabled") + ">" +
          "<span>As soon as possible <small>" + (asap ? esc(EO.whenLabel(m, "asap").replace("ASAP, ", "")) : "We're closed right now. Please schedule a time.") + "</small></span></label>" +
        '<label class="radio-row"><input type="radio" name="when" value="later"' + (later ? " checked" : "") + ">" +
          "<span>Schedule for later</span></label>" +
        '<label class="sr" for="co-time">Scheduled time</label>' +
        '<select id="co-time" class="select"' + (later ? "" : " disabled") + ">" + slots.map(function (s) {
          return '<option value="' + s.value + '"' + (s.value === when ? " selected" : "") + ">" + esc(s.label) + "</option>";
        }).join("") + "</select>" +
        '<p class="illus">Times are illustrative and based on sample hours.</p>' +
      "</fieldset>";
    if (m === "pickup") {
      return '<div class="place-card"><p class="place-name">' + esc(C.name) + "</p>" +
          "<p>" + esc(C.address.street) + "<br>" + esc(C.address.city) + ", " + esc(C.address.region) + "</p>" +
          '<p class="field-hint">' + esc(C.address.note) + ". Pickup shelf is just inside the front door, on the left.</p></div>" +
        timeBlock;
    }
    return '<div class="sample-tag">Sample address. This demo does not check addresses or send drivers.</div>' +
      '<div class="field-row">' + field("co-street", "Street address", { auto: "off", max: 80, cls: "wide", placeholder: "123 Sample Street" }) +
        field("co-apt", "Apt, suite or floor", { auto: "off", max: 30, optional: true }) + "</div>" +
      '<div class="field-row">' + field("co-city", "City", { auto: "off", max: 40, placeholder: C.address.city }) +
        field("co-zip", "ZIP code", { auto: "off", inputmode: "numeric", max: 5, placeholder: "80000" }) + "</div>" +
      field("co-dnote", "Delivery notes", { optional: true, max: 120, placeholder: "Gate code, which door, etc." }) +
      '<p class="deliv-facts"><span>Delivery fee <strong>' + money(O.delivery.feeCents) + "</strong></span>" +
        "<span>Minimum <strong>" + money(O.delivery.minimumCents) + "</strong></span>" +
        "<span>Estimate <strong>" + O.delivery.etaMin + "–" + O.delivery.etaMax + " min</strong></span>" +
        '<span class="illus">Illustrative values</span></p>' +
      timeBlock;
  }

  // Keep typed delivery fields when the panel re-renders (e.g. switching modes back).
  var kept = {};
  function keepFields() { $all("#mode-panel input[type=text]").forEach(function (i) { kept[i.id] = i.value; }); }
  function restoreFields() { $all("#mode-panel input[type=text]").forEach(function (i) { if (kept[i.id]) i.value = kept[i.id]; }); }

  var lastMode = null;
  function refresh() {
    if (!$("#co-form")) return;
    var lines = cart.lines();
    var slot = $("[data-mode-slot]", root);
    slot.innerHTML = EO.modeSwitch("on-page");
    if (lastMode !== cart.mode() || !$("#mode-panel").innerHTML) {
      keepFields();
      $("#mode-panel").innerHTML = modePanel();
      restoreFields();
      lastMode = cart.mode();
    }
    if (!lines.length) {
      $("#co-lines").innerHTML = '<div class="empty"><p class="empty-title">Your order is empty.</p>' +
        '<p>Add something from the menu to check out.</p><a class="btn btn-primary" href="menu.html">Browse the menu</a></div>';
    } else {
      $("#co-lines").innerHTML = '<ul class="lines">' + lines.map(function (l) { return EO.lineHTML(l); }).join("") + "</ul>";
    }
    renderTotals();
  }

  function renderTotals() {
    var t = cart.totals(tipRate), m = cart.mode();
    var rows = [
      ["Subtotal", money(t.subtotal)],
      ['Estimated tax <small>(' + (O.taxRate * 100).toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "%, illustrative)</small>", money(t.tax)]
    ];
    if (m === "delivery") rows.push(["Delivery fee <small>(illustrative)</small>", money(t.delivery)]);
    rows.push(["Tip" + (tipRate ? " <small>(" + Math.round(tipRate * 100) + "%)</small>" : ""), money(t.tip)]);
    $("#co-totals").innerHTML = rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") +
      '<div class="grand"><dt>Total</dt><dd>' + money(t.total) + "</dd></div>" +
      (t.belowMinimumBy && t.subtotal ? '<p class="foot-warn">Delivery has a ' + money(O.delivery.minimumCents) + " minimum. Add " + money(t.belowMinimumBy) + " more, or switch to pickup.</p>" : "");
    $("#place-total").textContent = t.subtotal ? money(t.total) : "";
    $all("[data-tip-amt]").forEach(function (s) {
      var r = +s.getAttribute("data-tip-amt");
      s.textContent = r ? money(Math.round(t.subtotal * r)) : "";
    });
  }

  /* ---------- validation ---------- */
  function setError(input, msg) {
    var f = input.closest(".field");
    f.classList.add("invalid");
    input.setAttribute("aria-invalid", "true");
    var p = $("#" + input.id + "-err"); p.textContent = msg; p.hidden = false;
  }
  function clearError(input) {
    var f = input.closest(".field");
    f.classList.remove("invalid");
    input.removeAttribute("aria-invalid");
    var p = $("#" + input.id + "-err"); if (p) p.hidden = true;
  }

  function validate() {
    var errors = [];
    function need(id, test, msg) {
      var el = document.getElementById(id);
      if (!el) return;
      clearError(el);
      if (!test(el.value.trim())) { setError(el, msg); errors.push({ id: id, msg: msg }); }
    }
    var t = cart.totals(tipRate);
    if (!cart.count()) errors.push({ id: null, msg: "Your order is empty. Add something from the menu first." });
    if (cart.hasUnavailable()) errors.push({ id: null, msg: "One item is sold out today. Please remove it from your order." });
    if (cart.mode() === "delivery") {
      if (t.belowMinimumBy && cart.count()) errors.push({ id: null, msg: "Delivery needs " + money(t.belowMinimumBy) + " more in your order, or switch to pickup." });
      need("co-street", function (v) { return v.length >= 4; }, "Enter a sample street address.");
      need("co-city", function (v) { return v.length >= 2; }, "Enter a city.");
      need("co-zip", function (v) { return /^\d{5}$/.test(v); }, "Enter a 5-digit ZIP code.");
    }
    var when = $("input[name=when]:checked");
    if (!when) errors.push({ id: null, msg: "Choose a time." });
    need("co-name", function (v) { return v.length >= 2; }, "Enter a name for the order.");
    need("co-phone", function (v) { return v.replace(/\D/g, "").length >= 10; }, "Enter a 10-digit phone number.");
    return errors;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    var errors = validate(), box = $("#err-summary");
    if (errors.length) {
      box.innerHTML = "<p><strong>Please check " + (errors.length === 1 ? "one thing" : errors.length + " things") + ":</strong></p><ul>" +
        errors.map(function (er) {
          return "<li>" + (er.id ? '<a href="#' + er.id + '">' + esc(er.msg) + "</a>" : esc(er.msg)) + "</li>";
        }).join("") + "</ul>";
      box.hidden = false;
      box.focus();
      box.scrollIntoView({ block: "center" });
      return;
    }
    box.hidden = true;
    submitting = true;
    var btn = $("#co-place");
    btn.disabled = true;
    btn.classList.add("loading");
    $(".btn-text", btn).textContent = "Placing sample order";
    var mode = cart.mode(), when = cart.when();
    var snapshot = { lines: cart.lines(), totals: cart.totals(tipRate), mode: mode, when: EO.whenLabel(mode, when), tipRate: tipRate };
    EO.orderService.submit({
      mode: mode, when: when, tipRate: tipRate,
      lines: snapshot.lines.map(function (l) { return { id: l.id, qty: l.qty, choices: l.choices, note: l.note }; })
    }).then(function (res) {
      submitting = false;
      cart.clear();
      showConfirmation(res, snapshot);
    });
  }

  function showConfirmation(res, s) {
    var t = s.totals;
    var rows = [["Subtotal", t.subtotal], ["Estimated tax", t.tax]];
    if (s.mode === "delivery") rows.push(["Delivery fee", t.delivery]);
    rows.push(["Tip", t.tip]);
    root.innerHTML =
      '<section class="confirm" aria-labelledby="done-title">' +
        '<div class="confirm-mark" aria-hidden="true">' + EO.ICON.check + "</div>" +
        '<h1 id="done-title" tabindex="-1">Demo order complete.</h1>' +
        '<p class="confirm-msg">This is a fictional restaurant website developed by Rivalto Media. No payment has been processed, and no order has been placed.</p>' +
        '<div class="confirm-card">' +
          '<p class="confirm-ref">Sample reference <strong>' + esc(res.reference) + "</strong></p>" +
          '<p class="confirm-when">' + (s.mode === "pickup"
            ? "Pickup at " + esc(C.address.street) + ". " + esc(s.when) + "."
            : "Delivery to the sample address. " + esc(s.when) + ".") + "</p>" +
          '<ul class="confirm-lines">' + s.lines.map(function (l) {
            return "<li><span>" + l.qty + " × " + esc(l.item.name) +
              (l.details.length ? "<small>" + esc(l.details.join(", ")) + "</small>" : "") + "</span><span>" + money(l.total) + "</span></li>";
          }).join("") + "</ul>" +
          '<dl class="totals">' + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + money(r[1]) + "</dd></div>"; }).join("") +
            '<div class="grand"><dt>Total</dt><dd>' + money(t.total) + "</dd></div></dl>" +
        "</div>" +
        '<div class="confirm-actions"><a class="btn btn-primary" href="menu.html">Start another sample order</a>' +
          '<a class="btn btn-ghost" href="index.html">Back to home</a></div>' +
      "</section>";
    window.scrollTo(0, 0);
    document.getElementById("done-title").focus();
    document.title = "Demo order complete | " + C.name;
  }

  cart.onChange(function (reason) {
    if (!$("#co-form")) return;
    if (reason === "mode") lastMode = null;
    refresh();
  });

  render();
})();
