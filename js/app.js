(() => {
  const S = window.SITE;
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem("bruiloft_" + k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem("bruiloft_" + k, JSON.stringify(v)); } catch {} }
  };

  // test mode: remember this page so the coming-soon page forwards card QR scans here

  // ---------- API (Apps Script; every call carries the card password) ----------
  const api = {
    async call(params, body) {
      const res = body
        ? await fetch(S.rsvpUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, pw }) })
        : await fetch(S.rsvpUrl + "?" + new URLSearchParams({ ...params, pw }));
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      return data;
    },
    auth: () => api.call({ a: "auth" }),
    find: q => api.call({ a: "find", q }),
    submit: payload => api.call({}, { a: "submit", ...payload })
  };

  // ---------- card password: from the QR (#password) or typed in; stored per browser ----------
  const SECTIONS = ["top", "verhaal", "programma", "rsvp", "locaties", "cadeau", "vragen", "fotos", "toegang"];
  // a scanned card always wins: drop the previous card and name
  const readHash = () => {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch {}
    if (!h || SECTIONS.includes(h)) return false;
    history.replaceState(null, "", location.pathname + location.search);
    return h;
  };
  let pw = readHash() || store.get("pw") || "";
  let C = null; // content for this card, from the backend

  // ---------- static content ----------
  document.querySelectorAll("[data-bind]").forEach(el => el.textContent = S[el.dataset.bind]);
  $("#story").innerHTML = S.story.map(p => `<p>${esc(p)}</p>`).join("");
  $("#gift-text").textContent = S.gift.text;
  if (S.gift.payUrl) $("#gift-pay").innerHTML = `<a class="btn" href="${esc(S.gift.payUrl)}" target="_blank" rel="noopener">${esc(S.gift.payLabel)}</a>`;
  if (S.showPhotos) {
    $("#fotos").hidden = false; $(".photos-link").hidden = false;
    $("#photos-btn").href = S.photosUrl;
  }

  // countdown
  const wedding = new Date(S.dateISO);
  const days = Math.ceil((new Date(wedding.toDateString()) - new Date(new Date().toDateString())) / 864e5);
  $("#countdown").textContent = days > 1 ? `Nog ${days} dagen` : days === 1 ? "Morgen is het zover!" : days === 0 ? "Vandaag is het zover!" : "Getrouwd!";

  // ---------- invite-dependent content: programme, places, faq ----------
  // Unknown visitors see no programme; known guests only see their own parts.
  const visibleParts = () => !C ? [] : (store.get("invite")?.parts || C.parts).filter(k => C.parts.includes(k));
  const placesFor = parts => Object.keys(C?.places || {}).filter(k => C.schedule.some(i => i.place === k && parts.includes(i.part)));

  function renderInvite() {
    const inv = store.get("invite");
    const parts = visibleParts();
    const items = C ? C.schedule.filter(i => parts.includes(i.part)) : [];
    document.querySelectorAll(".locked").forEach(el => el.hidden = !C);
    $("#toegang").hidden = !!C;
    // the cards for the date jar are at the borrel
    $("#datepot").hidden = !C || !C.parts.some(k => k !== "ceremonie");
    document.querySelectorAll('a[href="#rsvp"].btn, a[href="#toegang"].btn, .nav-cta').forEach(a => a.setAttribute("href", C ? "#rsvp" : "#toegang"));
    const lede = inv && C && parts.length < C.parts.length ? "Dat vieren we graag met jullie!" : C?.lede || "";
    $("#programma-lede").innerHTML = esc(lede) +
      (inv?.name ? ` <br><span class="small">Programma voor ${esc(inv.name)}. <button type="button" class="link-btn" id="not-me">Niet jij?</button></span>` : "");
    $("#contact").innerHTML = C ? `<p class="label">${esc(C.contact.title)}</p><p>${esc(C.contact.text)}</p><p><a href="mailto:${esc(C.contact.email)}">${esc(C.contact.email)}</a></p>` : "";
    // like the card: place and address once, under the last item at that place
    $("#timeline").innerHTML = items.map((i, n) => {
      const p = C.places[i.place], last = items[n + 1]?.place !== i.place;
      return `<li><div class="time">${esc(i.time)}${i.range ? "–" + esc(i.end) : ""}</div><div>
        <h3>${esc(i.title)}</h3>
        ${i.text ? `<p class="note">${esc(i.text)}</p>` : ""}
        ${last ? `<p class="where"><a href="#locaties" data-place="${esc(i.place)}">${esc(p.name)}</a></p><p class="addr">${esc(p.short || p.address)}</p>` : ""}</div></li>`;
    }).join("");
    $("#dresscode").innerHTML = items.length && S.dresscode
      ? `<hr class="rule"><p class="dresscode"><span class="label">Dresscode</span><em>${esc(S.dresscode)}</em></p>` : "";
    $("#cal-links").innerHTML = items.length ? `<a class="btn ghost" download="bruiloft-wouter-nynke.ics" href="${icsFile(items)}">Zet in je agenda</a>
      <a class="btn ghost" href="${googleLink(items)}" target="_blank" rel="noopener">Google Agenda</a>` : "";

    const pk = placesFor(parts);
    $("#locaties").hidden = !pk.length;
    $("#places").innerHTML = pk.map(k => { const p = C.places[k]; return `
      <article class="place" id="place-${k}">
        <h3>${esc(p.name)}</h3><p class="sub">${esc(items.filter(i => i.place === k).map(i => i.title.toLowerCase()).join(", "))}</p>
        <dl><dt>Adres</dt><dd>${esc(p.address)}</dd>
        <dt>Bereikbaarheid</dt><dd>${esc(p.travel)}</dd>
        <dt>Parkeren</dt><dd>${esc(p.parking)}</dd></dl>
        <a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.address)}">Route plannen</a>
      </article>`; }).join("");
    document.querySelector('.nav a[href="#locaties"]').parentElement.hidden = !pk.length;
    syncMap(pk);

    $("#faq").innerHTML = (C ? [...S.faq, ...C.faq] : []).filter(f => (!f.part || parts.includes(f.part)) && (!f.meal || parts.some(k => k !== "receptie")))
      .map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  }
  // back to an empty search, not the previous household's form
  function newSearch(forgetAnswer) {
    try { localStorage.removeItem("bruiloft_invite"); if (forgetAnswer) localStorage.removeItem("bruiloft_answered"); } catch {}
    $("#find-q").value = ""; $("#matches").innerHTML = ""; $("#find-hint").textContent = "";
    show(findForm); renderInvite(); $("#rsvp").scrollIntoView({ behavior: "smooth" }); $("#find-q").focus({ preventScroll: true });
  }
  document.addEventListener("click", e => { if (e.target.id === "not-me") newSearch(true); });

  // times are Dutch summer time (UTC+2) on the wedding day
  const utc = hm => { const [h, m] = hm.split(".").map(Number); const d = new Date(Date.UTC(2027, 3, 3, h - 2, m)); return d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; };
  function icsFile(items) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//bruiloft//NL", "CALSCALE:GREGORIAN"];
    items.forEach((i, n) => {
      const p = C.places[i.place];
      lines.push("BEGIN:VEVENT", `UID:bruiloft-${n}-${i.part}@wouterennynke`, `DTSTAMP:${utc("00.00")}`,
        `DTSTART:${utc(i.time)}`, `DTEND:${utc(i.end)}`, `SUMMARY:${S.names}: ${i.title}`,
        `LOCATION:${p.name}\\, ${p.address.replace(/,/g, "\\,")}`, "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"));
  }
  function googleLink(items) {
    const first = items[0], last = items[items.length - 1];
    const details = items.map(i => `${i.time} ${i.title} (${C.places[i.place].name})`).join("\n");
    return "https://calendar.google.com/calendar/render?" + new URLSearchParams({
      action: "TEMPLATE", text: `Bruiloft ${S.names}`, dates: `${utc(first.time)}/${utc(last.end)}`,
      details, location: `${C.places[first.place].address}`
    });
  }

  // ---------- map (only markers for visible places) ----------
  let map, layer, markers = {}, mapKeys = [];
  function syncMap(keys) {
    mapKeys = keys;
    if (!map || !window.L) return;
    layer.clearLayers(); markers = {};
    const icon = L.divIcon({ className: "", html: '<svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 39C15 39 2 23 2 14a13 13 0 0 1 26 0c0 9-13 25-13 25z" fill="#b5372b" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#2b2420"/></svg>', iconSize: [30, 40], iconAnchor: [15, 39], popupAnchor: [0, -34] });
    const pts = keys.map(k => { const p = C.places[k];
      markers[k] = L.marker([p.lat, p.lon], { icon }).addTo(layer).bindPopup(`<b>${esc(p.name)}</b><br>${esc(p.address)}`);
      return [p.lat, p.lon]; });
    if (pts.length === 1) map.setView(pts[0], 14); else if (pts.length) map.fitBounds(pts, { padding: [50, 50] });
  }
  function initMap() {
    if (map || !window.L) return;
    map = L.map("map", { scrollWheelZoom: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap-bijdragers" }).addTo(map);
    layer = L.layerGroup().addTo(map);
    syncMap(mapKeys);
  }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { initMap(); map?.invalidateSize(); } }, { rootMargin: "300px" }).observe($("#map"));
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-place]");
    if (!a) return;
    setTimeout(() => { initMap(); markers[a.dataset.place]?.openPopup(); markers[a.dataset.place] && map.panTo(markers[a.dataset.place].getLatLng()); }, 500);
  });

  // ---------- RSVP ----------
  const closed = new Date() > new Date(S.rsvpDeadline + "T23:59:59+01:00");
  $("#rsvp-lede").textContent = closed
    ? "De aanmeldtermijn is voorbij. Wil je nog iets wijzigen? Neem contact op met de ceremoniemeesters."
    : `Laat het ons ${S.rsvpDeadlineText} weten. Zoek je naam op; één antwoord per huishouden is genoeg.`;
  if (closed) $("#rsvp-app").hidden = true;

  const findForm = $("#rsvp-find"), form = $("#rsvp-form"), done = $("#rsvp-done");
  const show = step => [findForm, form, done].forEach(s => s.hidden = s !== step);

  findForm.addEventListener("submit", async e => {
    e.preventDefault();
    const q = $("#find-q").value.trim();
    const btn = findForm.querySelector("button"); btn.disabled = true;
    $("#find-hint").textContent = ""; $("#matches").innerHTML = "";
    try {
      const { households } = await api.find(q);
      if (!households.length) {
        $("#find-hint").innerHTML = `We vinden niemand met die naam. Typ je voor- én achternaam, of <button type="button" class="link-btn" id="open-form">vul het formulier zelf in</button>`;
      } else {
        $("#matches").innerHTML = households.map((h, i) =>
          `<li><button type="button" data-i="${i}">${esc(h.people.join(" en "))}</button></li>`).join("");
        $("#matches").onclick = ev => { const b = ev.target.closest("button[data-i]"); if (b) openForm(households[b.dataset.i]); };
        $("#find-hint").innerHTML = `Niet gevonden? <button type="button" class="link-btn" id="open-form">Vul het formulier zelf in</button>`;
      }
    } catch (err) {
      $("#find-hint").innerHTML = `<span class="error">Er ging iets mis. Probeer het later nog eens.</span>`;
    }
    btn.disabled = false;
  });
  findForm.addEventListener("click", e => { if (e.target.id === "open-form") openForm(null); });

  function personBlock(name, i, parts, open) {
    return `<div class="person" data-i="${i}">
      ${open ? `<label for="pn${i}">Naam</label><input id="pn${i}" class="pname" required value="${esc(name)}" placeholder="Voor- en achternaam">` : `<p class="person-name">${esc(name)}</p>`}
      <div class="choice" style="margin-top:.7rem">
        <input type="radio" name="come${i}" id="y${i}" value="ja" required><label for="y${i}">Ik kom graag</label>
        <input type="radio" name="come${i}" id="n${i}" value="nee"><label for="n${i}">Helaas, ik kan niet</label>
      </div>
      <div class="parts" hidden>
        ${parts.length > 1 ? `<p class="q">Ik ben erbij bij</p><div class="choice">${parts.map(p =>
          `<input type="checkbox" id="p${i}${p}" value="${p}" checked><label for="p${i}${p}">${esc(S.parts[p])}</label>`).join("")}</div>` : ""}
        ${parts.some(p => p !== "receptie") ? `<label for="d${i}">Dieetwensen of allergieën</label><input id="d${i}" class="diet" placeholder="Bijv. vegetarisch, notenallergie">` : ""}
      </div>
    </div>`;
  }

  function openForm(h) {
    const open = !h;
    if (h) { store.set("invite", { name: h.name, parts: h.parts }); renderInvite(); }
    // open form: only the parts on this card
    const parts = open ? visibleParts() : h.parts;
    const people = open ? [""] : h.people;
    form.dataset.code = open ? "" : h.code;
    form.dataset.name = open ? "" : h.name;
    form.dataset.parts = parts.join(",");
    form.innerHTML = `
      ${open ? `<p class="hint" style="margin-top:0">Vul in voor wie je antwoordt. Kom je met z'n tweeën? Voeg dan een persoon toe.</p>` : ""}
      <div id="people">${people.map((p, i) => personBlock(p, i, parts, open)).join("")}</div>
      ${open ? `<button type="button" class="link-btn" id="add-person">+ Persoon toevoegen</button>` : ""}
      <div class="field"><label for="email">Je e-mailadres <span style="text-transform:none;letter-spacing:0">(voor een bevestiging, optioneel)</span></label>
        <input id="email" type="email" autocomplete="email"></div>
      <div class="field"><label for="msg">Nog iets kwijt?</label><textarea id="msg" placeholder="Vraag of opmerking"></textarea></div>
      <div class="form-actions"><button type="button" class="link-btn" id="back">← Terug</button>
        <button class="btn" type="submit">Verstuur antwoord</button></div>
      <p class="error" id="form-err" aria-live="polite"></p>`;
    show(form);
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("change", e => {
    if (e.target.name?.startsWith("come")) {
      const p = e.target.closest(".person");
      p.querySelector(".parts").hidden = e.target.value !== "ja";
    }
    if (e.target.type === "checkbox") {
      const p = e.target.closest(".person"), d = p.querySelector(".diet");
      if (d) d.closest(".person").querySelectorAll('label[for^="d"], .diet').forEach(x => x.hidden = ![...p.querySelectorAll(".parts input:checked")].some(c => c.value !== "receptie"));
    }
  });
  form.addEventListener("click", e => {
    if (e.target.id === "back") newSearch(false);
    if (e.target.id === "add-person") {
      const n = form.querySelectorAll(".person").length;
      $("#people").insertAdjacentHTML("beforeend", personBlock("", n, form.dataset.parts.split(",").filter(Boolean), true));
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const parts = form.dataset.parts.split(",").filter(Boolean);
    $("#form-err").textContent = "";
    for (const el of form.querySelectorAll(".person")) {
      const n = el.querySelector(".pname");
      if (n && !n.value.trim()) { n.value = ""; n.reportValidity(); return; }
      const yes = form.querySelector(`input[name=come${el.dataset.i}]:checked`)?.value === "ja";
      if (yes && parts.length > 1 && !el.querySelector(".parts input[type=checkbox]:checked")) {
        $("#form-err").textContent = "Kies per persoon minstens één onderdeel, of kies “Helaas, ik kan niet”.";
        return;
      }
    }
    const people = [...form.querySelectorAll(".person")].map(el => {
      const i = el.dataset.i;
      const come = form.querySelector(`input[name=come${i}]:checked`)?.value === "ja";
      const chosen = parts.length > 1 ? [...el.querySelectorAll(".parts input[type=checkbox]:checked")].map(c => c.value) : parts;
      return {
        name: el.querySelector(".pname")?.value.trim() || el.querySelector(".person-name")?.textContent || "",
        come: come && (chosen.length > 0 || !parts.length),
        parts: come ? chosen : [],
        diet: come ? (el.querySelector(".diet")?.value.trim() || "") : ""
      };
    });
    const payload = {
      code: form.dataset.code, household: form.dataset.name || people.map(p => p.name).join(" & "),
      people, email: $("#email").value.trim(), message: $("#msg").value.trim()
    };
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Versturen…";
    try {
      await api.submit(payload);
      store.set("answered", { household: payload.household, at: new Date().toISOString() });
      renderInvite();
      renderDone(payload);
      $("#rsvp").scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      $("#form-err").textContent = "Versturen lukte niet. Probeer het nog eens, of mail ons als het blijft misgaan.";
      btn.disabled = false; btn.textContent = "Verstuur antwoord";
    }
  });

  function renderDone(p) {
    const anyone = p.people.some(x => x.come);
    done.innerHTML = `<p class="done-big">${anyone ? "Leuk, tot 3 april!" : "Jammer dat je er niet bij bent."}</p>
      <ul class="summary">${p.people.map(x => `<li><b>${esc(x.name)}</b>: ${x.come ? x.parts.map(k => esc(S.parts[k])).join(", ") || "komt" : "kan niet"}${x.diet ? ` <i>(${esc(x.diet)})</i>` : ""}</li>`).join("")}</ul>
      ${anyone ? `<p class="center"><a class="btn" href="#programma">Bekijk jouw programma</a></p>` : ""}
      <p class="hint center">Iets veranderd? Verstuur gewoon een nieuw antwoord; het laatste antwoord telt.
      <br><button type="button" class="link-btn" id="again">Nog iemand aanmelden</button></p>`;
    show(done);
  }
  done.addEventListener("click", e => { if (e.target.id === "again") newSearch(false); });

  const ans = store.get("answered");
  if (ans) $("#find-hint").textContent = `Je hebt al geantwoord voor ${ans.household}. Wil je iets wijzigen? Zoek je naam opnieuw op.`;

  // ---------- password gate ----------
  // the photo is in the public repo only encrypted; the key comes with the card content
  async function showPhoto(key) {
    const fig = $("#foto"), img = fig.querySelector("img");
    if (!key || img.src) return;
    try {
      const buf = await (await fetch("img/foto.bin")).arrayBuffer();
      const k = await crypto.subtle.importKey("raw", Uint8Array.from(atob(key), c => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
      const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k, buf.slice(12));
      img.src = URL.createObjectURL(new Blob([data], { type: "image/webp" }));
    } catch { fig.remove(); }
  }

  // a new card resets the household; a wrong one keeps the stored card
  async function unlock(fresh) {
    try { return await unlock_(fresh); } finally { document.documentElement.classList.remove("pw"); }
  }
  async function unlock_(fresh) {
    if (!pw) return renderInvite();
    document.body.classList.add("checking");
    try {
      C = await api.auth();
      if (fresh || pw !== store.get("pw")) {
        try { localStorage.removeItem("bruiloft_invite"); localStorage.removeItem("bruiloft_answered"); } catch {}
        $("#find-q").value = ""; $("#matches").innerHTML = ""; $("#find-hint").textContent = ""; show(findForm);
      }
      store.set("pw", pw);
      showPhoto(C.photoKey);
    } catch (err) {
      const prev = store.get("pw"), wrong = err.message === "wachtwoord";
      $("#pw-err").textContent = wrong ? "Dat wachtwoord kennen we niet. Kijk nog even op je kaart." : "Er ging iets mis. Probeer het later nog eens.";
      if (wrong && prev && prev !== pw) {
        // bad scan or typo: keep the card this browser already had
        pw = prev; document.body.classList.remove("checking");
        await unlock();
        if (C) $("#find-hint").textContent = "Die code kennen we niet; je ziet nog je eerdere kaart.";
        return;
      }
      if (wrong) { pw = ""; try { localStorage.removeItem("bruiloft_pw"); } catch {} }
      C = null;
    }
    document.body.classList.remove("checking");
    renderInvite();
  }
  $("#pw-form").addEventListener("submit", async e => {
    e.preventDefault();
    pw = $("#pw-input").value.trim(); $("#pw-err").textContent = "";
    const btn = e.target.querySelector("button"); btn.disabled = true;
    await unlock(true);
    btn.disabled = false;
    if (C) $("#programma").scrollIntoView({ behavior: "smooth" });
  });
  unlock(pw !== store.get("pw"));
  addEventListener("hashchange", () => { const h = readHash(); if (h) { pw = h; $("#pw-err").textContent = ""; unlock(true); } });
  // ---------- nav ----------
  const nav = $("#nav"), toggle = $(".nav-toggle"), ul = $("#nav ul");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });
  toggle.addEventListener("click", () => { const o = ul.classList.toggle("open"); toggle.setAttribute("aria-expanded", o); });
  ul.addEventListener("click", e => { if (e.target.tagName === "A") ul.classList.remove("open"); });
  const links = [...ul.querySelectorAll("a")];
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach(s => spy.observe(s));

  // reveal on scroll
  const rev = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); rev.unobserve(en.target); } }), { threshold: .12 });
  document.querySelectorAll("main section > *").forEach(el => { el.classList.add("reveal"); rev.observe(el); });
})();
