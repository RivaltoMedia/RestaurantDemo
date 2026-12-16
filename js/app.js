/*
  Ember & Oak: shared page behavior.
  Header, cart drawer, item dialog, toasts, mobile cart bar, and the home, menu and
  about pages. Checkout lives in checkout.js. Data comes from menu-data.js and
  config.js; cart rules come from cart.js.
*/
(function () {
  "use strict";
  var C = EO.CONFIG, cart = EO.cart;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var page = document.body.getAttribute("data-page");

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function img(item) { return "images/menu/" + item.image + ".webp"; }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  var ICON = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  EO.esc = esc;
  EO.ICON = ICON;

  function dietTags(item) {
    if (!item.dietary || !item.dietary.length) return "";
    return '<span class="diet">' + item.dietary.map(function (d) {
      var info = EO.DIETARY[d];
      return '<abbr title="' + esc(info.label) + '"><span aria-hidden="true">' + info.short + '</span><span class="sr">' + esc(info.label) + "</span></abbr>";
    }).join("") + "</span>";
  }
  EO.dietTags = dietTags;

  /* ---------- dialogs (open/close with a short transition) ---------- */
  function lockScroll() {
    var anyOpen = $all("dialog[open]").length > 0;
    document.documentElement.classList.toggle("modal-open", anyOpen);
  }
  function openDialog(d) {
    if (d.open) return;
    d.classList.remove("closing");
    d.showModal();
    lockScroll();
  }
  function closeDialog(d, after) {
    if (!d.open) { if (after) after(); return; }
    function done() {
      d.removeEventListener("animationend", done);
      d.classList.remove("closing");
      d.close();
      lockScroll();
      if (after) after();
    }
    if (reduceMotion.matches) return done();
    d.classList.add("closing");
    d.addEventListener("animationend", done);
    setTimeout(function () { if (d.classList.contains("closing")) done(); }, 400);
  }
  function wireDialog(d) {
    // Backdrop click closes. Esc uses the same animated close.
    d.addEventListener("click", function (e) { if (e.target === d) closeDialog(d); });
    d.addEventListener("cancel", function (e) { e.preventDefault(); closeDialog(d); });
    d.addEventListener("close", lockScroll);
  }

  /* ---------- shared markup injected on every page ---------- */
  document.body.insertAdjacentHTML("beforeend",
    '<dialog class="drawer" id="cart-drawer" aria-labelledby="cart-title">' +
      '<div class="drawer-head"><h2 id="cart-title">Your order</h2>' +
      '<button type="button" class="icon-btn" data-close aria-label="Close your order">' + ICON.close + "</button></div>" +
      '<div class="drawer-mode" data-mode-slot></div>' +
      '<div class="drawer-body" id="cart-body"></div>' +
      '<div class="drawer-foot" id="cart-foot"></div>' +
    "</dialog>" +
    '<dialog class="item-dialog" id="item-dialog" aria-labelledby="item-title"></dialog>' +
    '<div class="toast-wrap" aria-live="polite" role="status" id="toast"></div>' +
    '<div class="sr" aria-live="polite" id="announce"></div>' +
    '<div class="cartbar" id="cartbar" hidden><button type="button" class="cartbar-btn" data-open-cart>' +
      '<span class="cartbar-count" id="cartbar-count"></span><span class="cartbar-label">View order</span>' +
      '<span class="cartbar-total" id="cartbar-total"></span></button></div>');

  var drawer = $("#cart-drawer"), itemDialog = $("#item-dialog");
  wireDialog(drawer); wireDialog(itemDialog);
  $("[data-close]", drawer).addEventListener("click", function () { closeDialog(drawer); });

  function announce(text) {
    var a = $("#announce"); a.textContent = "";
    setTimeout(function () { a.textContent = text; }, 30);
  }
  EO.announce = announce;

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(html, withCartButton) {
    var t = $("#toast");
    t.innerHTML = '<div class="toast">' + ICON.check + "<p>" + html + "</p>" +
      (withCartButton ? '<button type="button" class="toast-btn" data-open-cart>View order</button>' : "") + "</div>";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.innerHTML = ""; }, 4200);
  }
  EO.toast = toast;

  /* ---------- pickup / delivery switch (used in the drawer and on the menu page) ---------- */
  var switchCount = 0;
  function modeSwitch(extraClass) {
    var n = ++switchCount, m = cart.mode();
    return '<div class="mode-switch ' + (extraClass || "") + '" role="radiogroup" aria-label="Pickup or delivery">' +
      ["pickup", "delivery"].map(function (v) {
        return '<label class="mode-opt"><input type="radio" name="mode-' + n + '" value="' + v + '"' + (m === v ? " checked" : "") +
          ' data-mode-input><span>' + (v === "pickup" ? "Pickup" : "Delivery") + "</span></label>";
      }).join("") + "</div>";
  }
  function modeDetail() {
    var o = C.ordering, m = cart.mode();
    var when = EO.whenLabel(m, EO.normalizeWhen(m, cart.when()));
    if (m === "pickup") {
      return "Pickup at " + esc(C.address.street) + ". " + esc(when) + ".";
    }
    return "Delivery within " + o.delivery.radiusMiles + " miles. " + EO.money(o.delivery.feeCents) +
      " fee, " + EO.money(o.delivery.minimumCents) + " minimum, " + esc(when) + ". <span class=\"illus\">Illustrative values.</span>";
  }
  EO.modeSwitch = modeSwitch;
  EO.modeDetail = modeDetail;

  document.addEventListener("change", function (e) {
    if (e.target.matches("[data-mode-input]")) {
      var box = e.target.closest("[data-mode-slot], [data-mode-live]");
      cart.setMode(e.target.value);
      // The switch is re-rendered on change; keep keyboard focus on it.
      var again = box && box.querySelector('[data-mode-input][value="' + e.target.value + '"]');
      if (again) again.focus();
      announce(e.target.value === "pickup" ? "Ordering for pickup." : "Ordering for delivery.");
    }
  });

  /* ---------- cart drawer ---------- */
  var lastOpener = null;
  function lineHTML(l, compact) {
    var opts = l.details.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("");
    if (l.note) opts += '<li class="line-note">Note: ' + esc(l.note) + "</li>";
    return '<li class="line' + (l.available ? "" : " unavailable") + '" data-uid="' + l.uid + '">' +
      (compact ? "" : '<img src="' + img(l.item) + '" alt="" width="72" height="54" loading="lazy">') +
      '<div class="line-main">' +
        '<p class="line-name">' + esc(l.item.name) + "</p>" +
        (opts ? '<ul class="line-opts">' + opts + "</ul>" : "") +
        (l.available ? "" : '<p class="line-warn">Sold out today. Please remove it to check out.</p>') +
        '<div class="line-ctrls">' +
          '<div class="stepper" role="group" aria-label="Quantity of ' + esc(l.item.name) + '">' +
            '<button type="button" data-qty="-1" aria-label="One less ' + esc(l.item.name) + '"' + (l.qty <= 1 ? " disabled" : "") + ">" + ICON.minus + "</button>" +
            '<output aria-live="off">' + l.qty + "</output>" +
            '<button type="button" data-qty="1" aria-label="One more ' + esc(l.item.name) + '"' + (l.qty >= cart.MAX_QTY ? " disabled" : "") + ">" + ICON.plus + "</button>" +
          "</div>" +
          (l.available ? '<button type="button" class="text-btn" data-edit>Edit</button>' : "") +
          '<button type="button" class="text-btn" data-remove>Remove</button>' +
        "</div>" +
      "</div>" +
      '<p class="line-price">' + EO.money(l.total) + "</p>" +
    "</li>";
  }
  EO.lineHTML = lineHTML;

  // Quantity, edit and remove buttons work the same in the drawer and on checkout.
  function handleLineClick(e) {
    var li = e.target.closest(".line");
    if (!li) return;
    var uid = li.getAttribute("data-uid"), line = cart.line(uid);
    if (!line) return;
    var list = li.parentNode;
    if (e.target.closest("[data-qty]")) {
      var delta = +e.target.closest("[data-qty]").getAttribute("data-qty");
      var which = delta > 0 ? "1" : "-1";
      cart.setQty(uid, line.qty + delta);
      announce(line.item.name + ", quantity " + (line.qty + delta) + ".");
      var again = list.querySelector('[data-uid="' + uid + '"] [data-qty="' + which + '"]');
      if (again && !again.disabled) again.focus();
      else { var out = list.querySelector('[data-uid="' + uid + '"] [data-qty]:not([disabled])'); if (out) out.focus(); }
    } else if (e.target.closest("[data-remove]")) {
      var next = li.nextElementSibling || li.previousElementSibling;
      var nextUid = next && next.getAttribute("data-uid");
      cart.remove(uid);
      announce(line.item.name + " removed from your order.");
      var target = nextUid && document.querySelector('[data-uid="' + nextUid + '"] [data-remove]');
      if (target) target.focus();
      else { var h = list.closest("dialog") ? $("#cart-title") : $("#summary-title"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } }
    } else if (e.target.closest("[data-edit]")) {
      openItem(line.id, uid, e.target.closest("[data-edit]"));
    }
  }
  EO.handleLineClick = handleLineClick;

  function renderDrawer() {
    var lines = cart.lines(), body = $("#cart-body"), foot = $("#cart-foot");
    var slot = $("[data-mode-slot]", drawer);
    slot.innerHTML = modeSwitch() + '<p class="mode-detail">' + modeDetail() + "</p>";
    if (!lines.length) {
      body.innerHTML = '<div class="empty"><p class="empty-title">Your order is empty.</p>' +
        "<p>Browse the menu and add a dish or two. Your order is saved on this device while you look around.</p></div>";
      foot.innerHTML = page === "menu"
        ? '<button type="button" class="btn btn-primary btn-block" data-close-drawer>Browse the menu</button>'
        : '<a class="btn btn-primary btn-block" href="menu.html">Browse the menu</a>';
      return;
    }
    body.innerHTML = '<ul class="lines">' + lines.map(function (l) { return lineHTML(l); }).join("") + "</ul>";
    var short = cart.totals().belowMinimumBy;
    foot.innerHTML =
      '<div class="sum-row sum-sub"><span>Subtotal <small>(' + plural(cart.count(), "item") + ')</small></span><strong>' + EO.money(cart.subtotal()) + "</strong></div>" +
      '<p class="foot-note">Tax' + (cart.mode() === "delivery" ? ", delivery fee" : "") + " and optional tip are added at checkout.</p>" +
      (short ? '<p class="foot-warn">Add ' + EO.money(short) + " more for delivery, or switch to pickup.</p>" : "") +
      (page === "checkout" ? '<button type="button" class="btn btn-primary btn-block" data-close-drawer>Back to checkout</button>'
        : '<a class="btn btn-primary btn-block" href="checkout.html">Go to checkout</a>') +
      '<div class="foot-links"><button type="button" class="text-btn" data-close-drawer>Continue browsing</button>' +
      '<span class="clear-wrap"><button type="button" class="text-btn danger" data-clear>Clear order</button></span></div>';
  }

  drawer.addEventListener("click", function (e) {
    if (e.target.closest("[data-close-drawer]")) {
      closeDialog(drawer, function () {
        if (page === "menu" && !lastOpener) { var s = $("#menu-search"); if (s) s.focus(); }
      });
      return;
    }
    if (e.target.closest("[data-clear]")) {
      var wrap = e.target.closest(".clear-wrap");
      wrap.innerHTML = '<span class="clear-confirm">Remove everything? <button type="button" class="text-btn danger" data-clear-yes>Yes, clear</button>' +
        '<button type="button" class="text-btn" data-clear-no>Keep</button></span>';
      $("[data-clear-no]", wrap).focus();
      return;
    }
    if (e.target.closest("[data-clear-no]")) { renderDrawer(); var c = $("[data-clear]", drawer); if (c) c.focus(); return; }
    if (e.target.closest("[data-clear-yes]")) {
      cart.clear(); announce("Your order is empty."); $("#cart-title").setAttribute("tabindex", "-1"); $("#cart-title").focus(); return;
    }
    handleLineClick(e);
  });

  function openCart(opener) {
    lastOpener = opener || document.activeElement;
    renderDrawer();
    openDialog(drawer);
    $("#cart-title").setAttribute("tabindex", "-1");
    $("#cart-title").focus();
  }
  drawer.addEventListener("close", function () {
    if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
    lastOpener = null;
  });
  EO.openCart = openCart;

  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open-cart]");
    if (opener) { e.preventDefault(); if (itemDialog.open) closeDialog(itemDialog); openCart(opener); }
  });

  /* ---------- header count, mobile cart bar ---------- */
  function renderCounts(reason) {
    var n = cart.count(), total = EO.money(cart.subtotal());
    $all("[data-cart-count]").forEach(function (b) {
      b.textContent = n;
      b.hidden = n === 0;
      if (reason === "add" && !reduceMotion.matches) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
    });
    $all("[data-cart-label]").forEach(function (el) {
      el.setAttribute("aria-label", "Your order, " + plural(n, "item"));
    });
    var bar = $("#cartbar");
    var show = n > 0 && page !== "checkout";
    bar.hidden = !show;
    document.body.classList.toggle("has-cartbar", show);
    $("#cartbar-count").textContent = n;
    $("#cartbar-total").textContent = total;
    $("#cartbar .cartbar-btn").setAttribute("aria-label", "View order, " + plural(n, "item") + ", " + total);
  }

  cart.onChange(function (reason) {
    renderCounts(reason);
    if (drawer.open) renderDrawer();
    $all("[data-mode-live]").forEach(function (el) {
      el.innerHTML = modeSwitch("on-page") + '<p class="mode-detail">' + modeDetail() + "</p>";
    });
  });

  /* ---------- item dialog ---------- */
  var current = null; // { item, uid, opener }

  function groupHTML(g, chosen, n) {
    var picked = chosen[g.id] || [];
    var hint = g.type === "single" ? (g.required ? "Required" : "Optional") : (g.max ? "Optional, up to " + g.max : "Optional");
    return '<fieldset class="opt-group" data-group="' + g.id + '" aria-describedby="hint-' + n + '">' +
      '<legend><span class="opt-title">' + esc(g.label) + '</span><span class="opt-hint' + (g.required ? " req" : "") + '" id="hint-' + n + '">' + hint + "</span></legend>" +
      '<p class="field-err" id="err-' + g.id + '" hidden></p>' +
      '<div class="opts">' + g.options.map(function (o) {
        return '<label class="opt"><input type="' + (g.type === "single" ? "radio" : "checkbox") + '" name="g-' + g.id + '" value="' + o.id + '"' +
          (picked.indexOf(o.id) >= 0 ? " checked" : "") + (g.type === "single" && g.required ? " required" : "") + ">" +
          '<span class="opt-label">' + esc(o.label) + "</span>" +
          (o.price ? '<span class="opt-price">+' + EO.money(o.price) + "</span>" : "") + "</label>";
      }).join("") + "</div></fieldset>";
  }

  function readChoices() {
    var choices = {};
    EO.groupsFor(current.item).forEach(function (g) {
      choices[g.id] = $all('input[name="g-' + g.id + '"]:checked', itemDialog).map(function (i) { return i.value; });
    });
    return choices;
  }

  function updateTotal() {
    var qty = +$("#item-qty", itemDialog).value;
    var unit = EO.unitPrice(current.item, readChoices());
    $("#item-total", itemDialog).textContent = EO.money(unit * qty);
    $("[data-q='-1']", itemDialog).disabled = qty <= 1;
    $("[data-q='1']", itemDialog).disabled = qty >= cart.MAX_QTY;
    // Respect "up to N" limits by disabling the rest.
    EO.groupsFor(current.item).forEach(function (g) {
      if (!g.max) return;
      var boxes = $all('input[name="g-' + g.id + '"]', itemDialog);
      var count = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) { b.disabled = !b.checked && count >= g.max; });
    });
  }

  function openItem(id, uid, opener) {
    var item = EO.itemById(id);
    if (!item) return;
    var line = uid ? cart.line(uid) : null;
    var chosen = line ? line.choices : EO.defaultChoices(item);
    current = { item: item, uid: line ? uid : null, opener: opener || document.activeElement };
    var groups = EO.groupsFor(item);
    itemDialog.innerHTML =
      '<form class="item-form" novalidate>' +
        '<button type="button" class="icon-btn item-close" data-item-close aria-label="Close">' + ICON.close + "</button>" +
        '<div class="item-scroll">' +
          '<div class="item-photo"><img src="' + img(item) + '" alt="' + esc(item.alt) + '" width="800" height="600"></div>' +
          '<div class="item-info">' +
            '<h2 id="item-title">' + esc(item.name) + "</h2>" +
            '<p class="item-desc">' + esc(item.description) + "</p>" +
            '<p class="item-meta"><span class="price">' + EO.money(item.price) + "</span>" + dietTags(item) + "</p>" +
            (item.available ? "" : '<p class="soldout-note">Sold out today. Check back tomorrow.</p>') +
            groups.map(function (g, i) { return groupHTML(g, chosen, i); }).join("") +
            '<div class="note-field"><label for="item-note">Special instructions <span class="opt-hint">Optional</span></label>' +
            '<textarea id="item-note" maxlength="140" rows="2" placeholder="Allergies or requests. The kitchen will do its best.">' + esc(line ? line.note : "") + "</textarea></div>" +
          "</div>" +
        "</div>" +
        '<div class="item-actions">' +
          '<div class="stepper stepper-lg" role="group" aria-label="Quantity">' +
            '<button type="button" data-q="-1" aria-label="Decrease quantity">' + ICON.minus + "</button>" +
            '<input id="item-qty" type="text" inputmode="numeric" value="' + (line ? line.qty : 1) + '" aria-label="Quantity" readonly>' +
            '<button type="button" data-q="1" aria-label="Increase quantity">' + ICON.plus + "</button>" +
          "</div>" +
          '<button type="submit" class="btn btn-primary btn-add"' + (item.available ? "" : " disabled") + ">" +
            "<span>" + (line ? "Update item" : "Add to order") + '</span><span class="btn-sum" id="item-total"></span></button>' +
        "</div>" +
      "</form>";
    updateTotal();
    openDialog(itemDialog);
    $("#item-title", itemDialog).setAttribute("tabindex", "-1");
    $("#item-title", itemDialog).focus();
    $(".item-scroll", itemDialog).scrollTop = 0;
  }
  EO.openItem = openItem;

  itemDialog.addEventListener("click", function (e) {
    if (e.target.closest("[data-item-close]")) { closeDialog(itemDialog); return; }
    var q = e.target.closest("[data-q]");
    if (q) {
      var input = $("#item-qty", itemDialog);
      input.value = Math.min(cart.MAX_QTY, Math.max(1, +input.value + +q.getAttribute("data-q")));
      updateTotal();
      announce("Quantity " + input.value);
    }
  });
  itemDialog.addEventListener("change", function (e) {
    if (!current) return;
    var fs = e.target.closest(".opt-group");
    if (fs && fs.classList.contains("invalid")) {
      fs.classList.remove("invalid");
      $(".field-err", fs).hidden = true;
      $all("input", fs).forEach(function (i) { i.removeAttribute("aria-invalid"); });
      fs.setAttribute("aria-describedby", fs.getAttribute("aria-describedby").replace(/ err-\S+/, ""));
    }
    updateTotal();
  });
  itemDialog.addEventListener("submit", function (e) {
    e.preventDefault();
    var choices = readChoices();
    var qty = +$("#item-qty", itemDialog).value;
    var note = $("#item-note", itemDialog).value;
    var res = current.uid ? cart.update(current.uid, qty, choices, note) : cart.add(current.item.id, qty, choices, note);
    if (!res.ok) {
      var first = null;
      res.errors.forEach(function (err) {
        var fs = err.group && $('[data-group="' + err.group + '"]', itemDialog);
        if (!fs) return;
        fs.classList.add("invalid");
        var p = $(".field-err", fs); p.textContent = err.message; p.hidden = false;
        $all("input", fs).forEach(function (i) { i.setAttribute("aria-invalid", "true"); });
        if (fs.getAttribute("aria-describedby").indexOf("err-") < 0) fs.setAttribute("aria-describedby", fs.getAttribute("aria-describedby") + " err-" + err.group);
        if (!first) first = fs;
      });
      if (first) {
        first.scrollIntoView({ block: "center", behavior: reduceMotion.matches ? "auto" : "smooth" });
        $("input", first).focus({ preventScroll: true });
      }
      announce(res.errors.map(function (x) { return x.message; }).join(" "));
      return;
    }
    var name = current.item.name, editing = !!current.uid, opener = current.opener, uid = current.uid;
    closeDialog(itemDialog, function () {
      if (editing) {
        announce(name + " updated.");
        var again = document.querySelector('[data-uid="' + uid + '"] [data-edit]');
        (again || $("#cart-title") || opener).focus();
      } else {
        toast("<strong>" + esc(name) + "</strong> added to your order.", true);
        confirmButton(opener);
        if (opener && document.contains(opener)) opener.focus();
      }
    });
  });
  itemDialog.addEventListener("close", function () {
    if (current && current.opener && document.contains(current.opener) && !itemDialog.dataset.keepFocus) {
      // Focus is set by the submit handler on success; on cancel, return to the opener.
      setTimeout(function () {
        if (document.activeElement === document.body && current && current.opener) current.opener.focus();
      }, 0);
    }
  });

  // Brief "Added" state on the button that started it.
  function confirmButton(btn) {
    if (!btn || !btn.classList || !btn.classList.contains("add-btn")) return;
    var label = btn.querySelector(".add-label");
    if (!label) return;
    var original = label.textContent;
    btn.classList.add("added");
    label.textContent = "Added";
    setTimeout(function () { btn.classList.remove("added"); label.textContent = original; }, 1600);
  }

  // Any "Add" button on the page. Items with a required choice open the dialog;
  // simple items are added right away with their default options.
  document.addEventListener("click", function (e) {
    var add = e.target.closest("[data-add]");
    var open = e.target.closest("[data-open]");
    if (add) {
      var item = EO.itemById(add.getAttribute("data-add"));
      if (!item || !item.available) return;
      if (EO.needsChoices(item)) { openItem(item.id, null, add); return; }
      cart.add(item.id, 1);
      toast("<strong>" + esc(item.name) + "</strong> added to your order.", true);
      confirmButton(add);
    } else if (open) {
      openItem(open.getAttribute("data-open"), null, open);
    }
  });

  /* ---------- dish cards ---------- */
  function addButton(item, label) {
    if (!item.available) return '<span class="soldout">Sold out today</span>';
    return '<button type="button" class="add-btn" data-add="' + item.id + '" aria-label="' +
      (EO.needsChoices(item) ? "Choose options for " : "Add ") + esc(item.name) + (EO.needsChoices(item) ? "" : " to your order") + '">' +
      ICON.plus + '<span class="add-label">' + (label || "Add") + "</span></button>";
  }

  function dishCard(item) {
    return '<article class="dish' + (item.available ? "" : " is-soldout") + '" data-id="' + item.id + '">' +
      '<div class="dish-body">' +
        '<h3 class="dish-name"><button type="button" class="dish-open" data-open="' + item.id + '">' + esc(item.name) + "</button></h3>" +
        '<p class="dish-desc">' + esc(item.description) + "</p>" +
        '<p class="dish-foot"><span class="price">' + EO.money(item.price) + "</span>" + dietTags(item) + "</p>" +
      "</div>" +
      '<div class="dish-media"><img src="' + img(item) + '" alt="' + esc(item.alt) + '" width="800" height="600" loading="lazy" decoding="async">' +
        addButton(item) + "</div>" +
    "</article>";
  }

  function favCard(item) {
    return '<article class="fav">' +
      '<div class="fav-photo"><img src="' + img(item) + '" alt="' + esc(item.alt) + '" width="800" height="600" loading="lazy" decoding="async"></div>' +
      '<div class="fav-body">' +
        '<div class="fav-top"><h3><button type="button" class="dish-open" data-open="' + item.id + '">' + esc(item.name) + "</button></h3>" +
        '<span class="price">' + EO.money(item.price) + "</span></div>" +
        '<p class="dish-desc">' + esc(item.description) + "</p>" +
        addButton(item, "Add to Order") +
      "</div>" +
    "</article>";
  }

  /* ---------- hours and status (any page) ---------- */
  function fillHours() {
    var st = EO.hours.status();
    $all("[data-open-status]").forEach(function (el) {
      el.innerHTML = '<span class="dot' + (st.open ? " on" : "") + '" aria-hidden="true"></span>' + st.text + (st.detail ? " · " + st.detail : "");
    });
    $all("[data-hours]").forEach(function (el) {
      var today = EO.hours.DAY[new Date().getDay()];
      el.innerHTML = EO.hours.rows().map(function (r) {
        return "<div><dt>" + r.days + "</dt><dd>" + r.text + "</dd></div>";
      }).join("");
      el.setAttribute("data-today", today);
    });
  }

  /* ---------- page: home ---------- */
  function initHome() {
    var grid = $("#favorites");
    if (grid) grid.innerHTML = EO.FAVORITES.map(function (id) { return favCard(EO.itemById(id)); }).join("");
  }

  /* ---------- page: menu ---------- */
  function initMenu() {
    var root = $("#menu-sections"), chips = $("#cat-chips");
    root.innerHTML = EO.CATEGORIES.map(function (c) {
      var items = EO.MENU.filter(function (i) { return i.category === c.id; });
      return '<section class="menu-cat" id="' + c.id + '" aria-labelledby="h-' + c.id + '">' +
        '<h2 id="h-' + c.id + '">' + esc(c.name) + '<span class="cat-count">' + items.length + "</span></h2>" +
        '<div class="dishes">' + items.map(dishCard).join("") + "</div></section>";
    }).join("");
    chips.innerHTML = EO.CATEGORIES.map(function (c) {
      return '<a class="chip" href="#' + c.id + '" data-chip="' + c.id + '">' + esc(c.name) + "</a>";
    }).join("");

    // Mode from the link (home page "Order Pickup" / "Order Delivery": menu.html#order-pickup).
    // A hash rather than ?mode= because it survives Cloudflare's clean-URL redirect.
    var hm = /^#order-(pickup|delivery)$/.exec(location.hash);
    if (hm) {
      if (cart.mode() !== hm[1]) cart.setMode(hm[1]);
      history.replaceState(null, "", location.pathname + location.search);
      setTimeout(function () { toast("Ordering for <strong>" + hm[1] + "</strong>. You can switch any time.", false); }, 300);
    }
    $all("[data-mode-live]").forEach(function (el) {
      el.innerHTML = modeSwitch("on-page") + '<p class="mode-detail">' + modeDetail() + "</p>";
    });

    // Search and dietary filters.
    var search = $("#menu-search"), status = $("#filter-status"), empty = $("#menu-empty");
    var active = [];
    function matches(item, words) {
      var hay = (item.name + " " + item.description + " " + (item.tags || []).join(" ")).toLowerCase();
      var dietOk = active.every(function (d) { return item.dietary.indexOf(d) >= 0 || (d === "v" && item.dietary.indexOf("vg") >= 0); });
      return dietOk && words.every(function (w) { return hay.indexOf(w) >= 0; });
    }
    function apply() {
      var words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var filtering = words.length || active.length, shown = 0;
      EO.CATEGORIES.forEach(function (c) {
        var sec = document.getElementById(c.id), visible = 0;
        $all(".dish", sec).forEach(function (card) {
          var ok = matches(EO.itemById(card.getAttribute("data-id")), words);
          if (ok && card.hidden) { card.classList.remove("fade-in"); void card.offsetWidth; card.classList.add("fade-in"); }
          card.hidden = !ok;
          if (ok) visible++;
        });
        sec.hidden = visible === 0;
        $(".cat-count", sec).textContent = visible;
        var chip = $('[data-chip="' + c.id + '"]');
        chip.classList.toggle("is-empty", visible === 0);
        if (visible === 0) chip.setAttribute("aria-disabled", "true"); else chip.removeAttribute("aria-disabled");
        shown += visible;
      });
      empty.hidden = shown > 0;
      status.textContent = filtering ? (shown ? plural(shown, "dish") .replace("dishs", "dishes") + " match" + (shown === 1 ? "es" : "") : "No dishes match") : "";
      $("#filters-clear").hidden = !filtering;
      measureTools();
    }
    var timer;
    search.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(apply, 120); });
    $("#menu-search-form").addEventListener("submit", function (e) { e.preventDefault(); apply(); });
    $all("[data-diet]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = b.getAttribute("data-diet"), on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", on);
        active = on ? active.concat(d) : active.filter(function (x) { return x !== d; });
        apply();
      });
    });
    function clearAll() {
      search.value = ""; active = [];
      $all("[data-diet]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      apply(); search.focus();
    }
    $("#filters-clear").addEventListener("click", clearAll);
    $("#empty-clear").addEventListener("click", clearAll);

    // Category chips: jump to the section and keep the active chip in view.
    chips.addEventListener("click", function (e) {
      var a = e.target.closest(".chip");
      if (!a) return;
      e.preventDefault();
      if (a.getAttribute("aria-disabled") === "true") return;
      var sec = document.getElementById(a.getAttribute("data-chip"));
      measureTools();
      spyPausedUntil = Date.now() + 900;
      sec.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", "#" + sec.id);
      setActive(sec.id);
      var h = $("h2", sec); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
    });
    function setActive(id) {
      $all(".chip", chips).forEach(function (c) {
        var on = c.getAttribute("data-chip") === id;
        if (on) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
        if (on) {
          var left = c.offsetLeft - chips.clientWidth / 2 + c.clientWidth / 2;
          chips.scrollTo({ left: left, behavior: reduceMotion.matches ? "auto" : "smooth" });
        }
      });
    }
    // Sections scroll to just below the sticky header and category bar.
    var spyPausedUntil = 0;
    // On phones only the category chips stay pinned: the search row slides up under the header.
    function measureTools() {
      var shift = window.innerWidth < 900 ? $(".tools-row").offsetHeight : 0;
      var h = $(".site-head").offsetHeight + $(".menu-tools").offsetHeight - shift;
      document.documentElement.style.setProperty("--tools-shift", shift + "px");
      document.documentElement.style.setProperty("--sticky-h", h + "px");
    }
    measureTools();
    window.addEventListener("resize", measureTools);
    var spyLock = 0;
    window.addEventListener("scroll", function () {
      if (spyLock || Date.now() < spyPausedUntil) return;
      spyLock = requestAnimationFrame(function () {
        spyLock = 0;
        var line = $(".menu-tools").getBoundingClientRect().bottom + 40, cur = null;
        $all(".menu-cat:not([hidden])").forEach(function (s) { if (s.getBoundingClientRect().top <= line) cur = s.id; });
        if (!cur) { var f = $(".menu-cat:not([hidden])"); cur = f && f.id; }
        var now = $(".chip[aria-current]", chips);
        if (!now || now.getAttribute("data-chip") !== cur) setActive(cur);
      });
    }, { passive: true });
    setActive(EO.CATEGORIES[0].id);
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 0);
    }
  }

  /* ---------- mobile navigation ---------- */
  var navBtn = $("#nav-toggle"), nav = $("#site-nav");
  if (navBtn && nav) {
    navBtn.addEventListener("click", function () {
      var open = navBtn.getAttribute("aria-expanded") !== "true";
      navBtn.setAttribute("aria-expanded", open);
      nav.classList.toggle("open", open);
      if (open) { var first = $("a", nav); if (first) first.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        navBtn.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); navBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !navBtn.contains(e.target)) {
        navBtn.setAttribute("aria-expanded", "false"); nav.classList.remove("open");
      }
    });
  }

  // Year in the footer.
  $all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  fillHours();
  renderCounts();
  if (page === "home") initHome();
  if (page === "menu") initMenu();
  document.documentElement.classList.add("js");
})();
