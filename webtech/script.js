// A jQuery "document ready" függvénye: megvárja, amíg az oldal teljesen betöltődik
$(function () {
  "use strict"; // Szigorú mód: segít elkerülni a gyakori kódolási hibákat

  // Fő kép animációja: elrejti, majd 1.2 másodperc alatt fokozatosan megjeleníti
  $(".main-image").hide().fadeIn(1200);

  /* --- VÁLTOZÓK ÉS ELEMEK KIVÁLASZTÁSA --- */
  const $form        = $("#adoptionForm"); // Az űrlap
  const $inputs      = $form.find("input, textarea"); // Minden beviteli mező
  const $name        = $("#name"); // Név mező
  const $email       = $("#email"); // Email mező
  const $telefon     = $("#telefon"); // Telefonszám mező
  const $cats        = $("input[name='cat']"); // Cica választó rádiógombok
  const $newsletter  = $("#newsletter"); // Hírlevél checkbox
  const $adoptDate   = $("#adoptDate"); // Dátumválasztó
  const $success     = $("#success"); // Sikeres küldés üzenet doboza
  const $catColor    = $("#catColor"); // Színválasztó
  const $catColorMsg = $("#catColorError"); // Színválasztó hibaüzenete

  /* --- SEGÉDFÜGGVÉNYEK --- */
  // Hiba beállítása egy adott elemen: piros keret + üzenet megjelenítése
  function setError($el, msgText = "", $msgEl = null) {
    $el.addClass("error");
    if ($msgEl && msgText) $msgEl.text(msgText).removeClass("hidden");
  }

  // Hiba törlése: piros keret levétele + üzenet elrejtése
  function clearError($el, $msgEl = null) {
    $el.removeClass("error");
    if ($msgEl) $msgEl.addClass("hidden");
  }

  // Odagörget az első hibás mezőhöz, hogy a felhasználó lássa, mit rontott el
  function scrollToFirstError() {
    const $first = $form.find(".error").first();
    if ($first.length) {
      $("html, body").animate({ scrollTop: $first.offset().top - 120 }, 300);
      $first.focus();
    }
  }

  // HTML karakterek cseréje biztonsági okokból (XSS védelem)
  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  /* --- VALIDÁCIÓS (ELLENŐRZŐ) FÜGGVÉNYEK --- */
  // Reguláris kifejezések (Regex) az email és magyar telefonszám formátumhoz
  const EMAIL_RE  = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const HU_TEL_RE = /^(?:\+36|06)(?:\s?\d){8,9}$/;

  function isValidEmail(str)   { return EMAIL_RE.test(str.trim()); }
  function isValidHuPhone(str) { return HU_TEL_RE.test(str.trim()); }
  // Megnézi, hogy a dátum nem múltbeli-e
  function isNotPast(dateStr) {
    if (!dateStr) return true; // Ha nincs dátum, azt elfogadjuk (opcionális)
    const today = new Date(); today.setHours(0,0,0,0);
    const d = new Date(dateStr);
    return d >= today;
  }

  // Név ellenőrzése: legalább 2 karakter legyen
  function validateName() {
    const $msg = $("#err-name");
    const ok   = $name.val().trim().length >= 2;
    ok ? clearError($name, $msg) : setError($name, "Kérjük, add meg a teljes neved!", $msg);
    return ok;
  }

  // Email ellenőrzése
  function validateEmail() {
    const $msg = $("#err-email");
    const ok   = isValidEmail($email.val());
    ok ? clearError($email, $msg) : setError($email, "Kérjük, érvényes e-mail címet adj meg!", $msg);
    return ok;
  }

  // Telefon ellenőrzése
  function validateTelefon() {
    const $msg = $("#err-telefon");
    const ok   = isValidHuPhone($telefon.val());
    ok ? clearError($telefon, $msg) : setError($telefon, "Kérjük, érvényes magyar telefonszámot adj meg!", $msg);
    return ok;
  }

  // Macska színválasztó ellenőrzése
  function validateCatColor() {
    const val = ($catColor.val() || "").trim();
    const hasValue = val.length > 0;
    if (!hasValue) {
      setError($catColor, "Kérlek, válaszd ki, milyen színű cicát szeretnél!", $catColorMsg);
      return false;
    }
    clearError($catColor, $catColorMsg);
    return true;
  }

  // Cica kiválasztásának ellenőrzése (van-e bejelölve rádió gomb)
  function validateCat() {
    const anyChecked = $cats.filter(":checked").length > 0;
    if (!anyChecked) {
      // Ha nincs hibaüzenet elem, létrehozzuk dinamikusan
      if (!$("#err-cat").length) {
        const $warn = $('<div id="err-cat" class="error-text mt-1">Kérjük, válassz egy cicát!</div>');
        $cats.last().closest(".form-row").append($warn);
      }
      $cats.closest(".form-row").find(".inline").addClass("error");
      return false;
    }
    $("#err-cat").remove(); // Ha minden oké, töröljük a hibaüzenetet
    $cats.closest(".form-row").find(".inline").removeClass("error");
    return true;
  }

  // Dátum ellenőrzése
  function validateDate() {
    const val  = $adoptDate.val();
    if (!val) return true;
    let $msg   = $("#err-date");
    if (!isNotPast(val)) {
      if (!$msg.length) {
        $msg = $('<div id="err-date" class="error-text mt-1"></div>');
        $adoptDate.closest(".form-row").append($msg);
      }
      setError($adoptDate, "A dátum nem lehet múltbeli.", $msg);
      return false;
    }
    clearError($adoptDate, $msg);
    return true;
  }

  /* --- ESEMÉNYKEZELŐK (EVENT LISTENERS) --- */
  // Amikor a felhasználó gépel vagy elhagyja a mezőt (blur), azonnal ellenőrzünk
  $name.on("blur input",       validateName);
  $email.on("blur input",      validateEmail);
  $telefon.on("blur input",    validateTelefon);
  $adoptDate.on("change blur", validateDate);
  $cats.on("change",           validateCat);
  $catColor.on("change input", validateCatColor);

  // Az ŰRLAP BEKÜLDÉSE (Submit)
  $form.on("submit", function (e) {
    e.preventDefault(); // Megakadályozza az oldal újratöltését

    // Először törlünk minden korábbi hibaállapotot
    $inputs.removeClass("error");
    $(".error-text, #catColorError").addClass("hidden");

    // Lefuttatjuk az összes ellenőrzést
    const okName     = validateName();
    const okEmail    = validateEmail();
    const okTelefon  = validateTelefon();
    const okCatColor = validateCatColor();
    const okCat      = validateCat();
    const okDate     = validateDate();
    // Ha minden igaz (true), akkor valid az űrlap
    const valid      = okName && okEmail && okTelefon && okCatColor && okCat && okDate;

    if (!valid) { scrollToFirstError(); return; } // Ha hiba van, odagörgetünk és kilépünk

    // SIKERES KÜLDÉS
    $success.stop(true, true).hide()
      .text("Köszönjük az érdeklődést! Hamarosan felvesszük a kapcsolatot.")
      .fadeIn(300);

    // Adatok összegyűjtése az összefoglalóhoz
    const pickedCat       = ($cats.filter(":checked").val() || "–");
    const wantsNewsletter = $newsletter.is(":checked") ? "Igen" : "Nem";
    const dateVal         = $adoptDate.val() ? new Date($adoptDate.val()).toLocaleDateString() : "Nincs megadva";
    const chosenColor     = ($catColor.val() || "").toUpperCase();

    // Dinamikus HTML összefoglaló beszúrása
    $("#submission-summary").remove();
    const $summary = $(`
      <div id="submission-summary" class="card mt-2">
        <h3>Összegzés</h3>
        <p class="muted">Ezeket az adatokat küldted el:</p>
        <ul>
          <li><strong>Név:</strong> ${escapeHtml($name.val().trim())}</li>
          <li><strong>E-mail:</strong> ${escapeHtml($email.val().trim())}</li>
          <li><strong>Telefonszám:</strong> ${escapeHtml($telefon.val().trim())}</li>
          <li><strong>Kívánt cicaszín:</strong> ${escapeHtml(chosenColor)}</li>
          <li><strong>Választott cica:</strong> ${escapeHtml(pickedCat)}</li>
          <li><strong>Hírlevél:</strong> ${wantsNewsletter}</li>
          <li><strong>Tervezett dátum:</strong> ${escapeHtml(dateVal)}</li>
        </ul>
      </div>
    `);
    $success.after($summary.hide());
    $summary.slideDown(250);

    this.reset(); // Űrlap mezőinek törlése
  });

  // Hírlevél checkbox figyelése: ha bepipálják, kiír egy üzenetet
  $newsletter.on("change", function () {
    $("#newsletter-note").remove();
    if (this.checked) {
      const $note = $(`
        <p id="newsletter-note" class="muted mt-2">
          Köszönjük! Havonta egyszer küldünk cicás híreket és örökbefogadási tippeket. 🐾
        </p>
      `);
      $form.append($note.hide());
      $note.fadeIn(200);
    }
  });

  // Enter gomb lenyomására elküldi az űrlapot (kivéve textarea esetén)
  $inputs.on("keypress", function (e) {
    if (e.which === 13 && $(this).is("textarea") === false) {
      e.preventDefault();
      $form.trigger("submit");
    }
  });
});

/* --- JSON BETÖLTÉS RÉSZ (Külön modul) --- */
$(function () {
  const $btn  = $("#loadJsonBtn"); // A gomb
  const $list = $("#jsonList"); // A lista (ul)
  if (!$btn.length) return; // Ha nincs gomb az oldalon, kilép

  const JSON_URL = "cats.json"; // A fájl neve

  // Tartalék adat, ha a fájl betöltése nem sikerülne
  const FALLBACK = {
    favourites: [ /* ... macskák listája ... */
      {
        "name": "Bacon",
        "age": "1-2 év",
        "breed": "fehér házi hosszúszőrű",
        "health": { "vaccinated": true, "neutered": true }
      },
      {
        "name": "Bandit",
        "age": "6-12 hónap",
        "breed": "fehér-szürke házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": false }
      },
      {
        "name": "Batman",
        "age": "2-3 hónap",
        "breed": "tarka házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Bibble",
        "age": "2-3 hónap",
        "breed": "világos házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Bob",
        "age": "1-2 év",
        "breed": "vörös házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": true }
      },
      {
        "name": "Cheerios",
        "age": "1-2 hónap",
        "breed": "cirmos házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Cheeseburger",
        "age": "3-4 hónap",
        "breed": "fehér-szürke házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Dumpster",
        "age": "2-3 hónap",
        "breed": "fehér-barna foltos házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Fishbait",
        "age": "3-5 hónap",
        "breed": "cirmos házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": false }
      },
      {
        "name": "Ginger",
        "age": "1-2 hónap",
        "breed": "vörös házi hosszúszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Gremlin",
        "age": "1-2 hónap",
        "breed": "fekete házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Ketchup",
        "age": "4-6 hónap",
        "breed": "fehér-fekete házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": true }
      },
      {
        "name": "Lightning",
        "age": "2-3 hónap",
        "breed": "tarka házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "McQueen",
        "age": "2-3 hónap",
        "breed": "cirmos házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Monopoly",
        "age": "3-4 hónap",
        "breed": "fehér házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": false }
      },
      {
        "name": "Noodle",
        "age": "2-3 hónap",
        "breed": "vörös házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Pickle",
        "age": "3-4 hónap",
        "breed": "fehér házi rövidszőrű",
        "health": { "vaccinated": false, "neutered": false }
      },
      {
        "name": "Skull_Crusher",
        "age": "1-2 év",
        "breed": "fehér házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": true }
      },
      {
        "name": "Wet_Bread",
        "age": "1-2 év",
        "breed": "krémszínű házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": true }
      },
      {
        "name": "William",
        "age": "1-2 év",
        "breed": "krémszínű-szürke házi rövidszőrű",
        "health": { "vaccinated": true, "neutered": true }
      }
    ]
  };

  $btn.on("click", function () {
    $list.html('<li class="muted">Betöltés…</li>'); // Töltés szöveg

    // Megpróbáljuk betölteni a JSON fájlt (AJAX kérés)
    $.getJSON(JSON_URL)
      .done(function (data) {
        if (data && Array.isArray(data.favourites)) {
          renderList(data.favourites); // Siker: megjelenítjük az adatokat
        } else {
          renderList(FALLBACK.favourites); // Ha hibás az adat, jön a tartalék
        }
      })
      .fail(function () {
        renderList(FALLBACK.favourites); // Hiba esetén (pl. 404) is tartalék
      });
  });

  // Lista generáló függvény
  function renderList(cats) {
    $list.empty();
    cats.forEach(function (c) {
      // Minden macskához egy <li> elemet készítünk
      const li = `<li><strong>${c.name}</strong> — ${c.age}, ${c.breed}
        <span class="muted"> [oltott: ${c.health && c.health.vaccinated ? "igen" : "nem"},
        ivartalan: ${c.health && c.health.neutered ? "igen" : "nem"}]</span></li>`;
      $list.append(li);
    });
    $list.hide().fadeIn(220);
  }
});

/* --- VIDEÓ VEZÉRLÉS RÉSZ --- */
$(function(){
  const video = document.getElementById("cicaVideo");
  if (!video) return;
  // Gombok eseménykezelői
  $("#playBtn").on("click",  () => video.play()); // Lejátszás
  $("#pauseBtn").on("click", () => video.pause()); // Szünet
  $("#slowerBtn").on("click",() => video.playbackRate = Math.max(0.25, video.playbackRate - 0.25)); // Lassítás
  $("#fasterBtn").on("click",() => video.playbackRate = Math.min(3, video.playbackRate + 0.25)); // Gyorsítás
  // Némítás gomb: váltogatja a némítást és a gomb feliratát
  $("#muteBtn").on("click",  function(){
    video.muted = !video.muted;
    $(this).text(video.muted ? "Visszahangosít" : "Némítás");
  });
});