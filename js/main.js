/* ==========================================================
   hair salon LUXE メインスクリプト
   ========================================================== */
(function () {
  'use strict';

  // JSが動いていることをCSSに知らせる(アニメーション用)
  document.documentElement.classList.add('js');

  document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initNav();
    initFadeIn();
    initForm();
  });

  /* ---------- ヘッダー:スクロール後に背景色を付ける ---------- */
  function initHeader() {
    var header = document.getElementById('header');
    if (!header) return;

    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- ハンバーガーメニュー ---------- */
  function initNav() {
    var header = document.getElementById('header');
    var toggle = document.querySelector('.header__toggle');
    var nav = document.getElementById('global-nav');
    if (!header || !toggle || !nav) return;

    var mq = window.matchMedia('(min-width: 768px)');

    function setOpen(open) {
      header.classList.toggle('is-open', open);
      document.body.classList.toggle('is-nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    }

    toggle.addEventListener('click', function () {
      setOpen(!header.classList.contains('is-open'));
    });

    // リンクを押したらメニューを閉じる
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    // Escキーで閉じる
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    // PC幅になったら開いた状態を解除する
    mq.addEventListener('change', function (e) {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------- スクロールで要素をふわっと表示 ---------- */
  function initFadeIn() {
    var targets = document.querySelectorAll('.fade-in');

    // IntersectionObserver非対応の場合はすぐに表示する
    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- お問い合わせ・ご予約フォーム ---------- */
  function initForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var complete = document.getElementById('form-complete');
    var reserveFields = document.getElementById('reserve-fields');
    var messageRequired = document.getElementById('message-required');
    var messageOptional = document.getElementById('message-optional');

    // 時間帯の選択肢(10:00〜17:00、1時間刻み・仮)
    var TIME_START = 10;
    var TIME_END = 17;
    form.querySelectorAll('.js-time').forEach(function (select) {
      for (var h = TIME_START; h <= TIME_END; h++) {
        var label = h + ':00';
        var option = document.createElement('option');
        option.value = label;
        option.textContent = label;
        select.appendChild(option);
      }
    });

    // 日付:今日より前は選べないようにする
    var today = getTodayString();
    form.querySelectorAll('.js-date').forEach(function (input) {
      input.min = today;
    });

    // 種別の切り替え(お問い合わせ時はメニューと希望日時を隠す)
    function isReserve() {
      return form.elements.type.value === 'reserve';
    }

    function updateType() {
      var reserve = isReserve();
      reserveFields.hidden = !reserve;
      messageRequired.hidden = reserve;
      messageOptional.hidden = !reserve;

      // 切り替えで不要になったエラーは消す
      ['menu', 'date1', 'date2', 'message'].forEach(clearError);
    }

    form.querySelectorAll('input[name="type"]').forEach(function (radio) {
      radio.addEventListener('change', updateType);
    });
    updateType();

    // 入力し直したらその項目のエラーを消す
    form.addEventListener('input', function (e) {
      var group = e.target.closest('[data-field]');
      if (group) clearError(group.getAttribute('data-field'));
    });
    form.addEventListener('change', function (e) {
      var group = e.target.closest('[data-field]');
      if (group) clearError(group.getAttribute('data-field'));
    });

    // 送信時
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var errors = validate();
      if (errors.length > 0) {
        errors.forEach(function (err) { showError(err.field, err.message); });
        // 最初のエラー項目へフォーカス
        var first = errors[0].focus;
        if (first) first.focus();
        return;
      }

      // 入力内容はどこにも送信・保存せず、完了メッセージに切り替える
      form.reset();
      form.hidden = true;
      complete.hidden = false;
      complete.focus();
    });

    /* 入力チェック:エラーの配列を画面の並び順で返す */
    function validate() {
      var el = form.elements;
      var reserve = isReserve();
      var errors = [];

      // 前回のエラーをすべて消す
      form.querySelectorAll('[data-field]').forEach(function (group) {
        clearError(group.getAttribute('data-field'));
      });

      // お名前
      if (el.name.value.trim() === '') {
        errors.push({ field: 'name', focus: el.name, message: 'お名前を入力してください。' });
      }

      // メールアドレス
      var email = el.email.value.trim();
      if (email === '') {
        errors.push({ field: 'email', focus: el.email, message: 'メールアドレスを入力してください。' });
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({ field: 'email', focus: el.email, message: 'メールアドレスの形式が正しくありません(例:example@luxe.jp)。' });
      }

      // 電話番号(数字とハイフンのみ、数字10〜11桁)
      var tel = el.tel.value.trim();
      var digits = tel.replace(/-/g, '');
      if (tel === '') {
        errors.push({ field: 'tel', focus: el.tel, message: '電話番号を入力してください。' });
      } else if (!/^[0-9-]+$/.test(tel) || digits.length < 10 || digits.length > 11) {
        errors.push({ field: 'tel', focus: el.tel, message: '電話番号は数字とハイフンで、10〜11桁で入力してください。' });
      }

      if (reserve) {
        // 希望メニュー
        var checkedMenu = form.querySelectorAll('input[name="menu"]:checked');
        if (checkedMenu.length === 0) {
          errors.push({
            field: 'menu',
            focus: form.querySelector('input[name="menu"]'),
            message: '希望メニューを1つ以上選択してください。'
          });
        }

        // 第1希望日時(必須)
        var date1Error = checkDateTime(el.date1, el.time1, true);
        if (date1Error) errors.push({ field: 'date1', focus: date1Error.focus, message: date1Error.message });

        // 第2希望日時(任意。入力した場合のみチェック)
        var date2Error = checkDateTime(el.date2, el.time2, false);
        if (date2Error) errors.push({ field: 'date2', focus: date2Error.focus, message: date2Error.message });
      } else {
        // ご要望・ご質問(お問い合わせ時のみ必須)
        if (el.message.value.trim() === '') {
          errors.push({ field: 'message', focus: el.message, message: 'お問い合わせ内容を入力してください。' });
        }
      }

      // 同意
      if (!el.agree.checked) {
        errors.push({ field: 'agree', focus: el.agree, message: '個人情報の取り扱いへの同意が必要です。' });
      }

      return errors;
    }

    /* 日付+時間帯のチェック */
    function checkDateTime(dateInput, timeSelect, required) {
      var date = dateInput.value;
      var time = timeSelect.value;

      if (!required && date === '' && time === '') return null;

      if (date === '') {
        return { focus: dateInput, message: '希望日を選択してください。' };
      }
      if (date < today) {
        return { focus: dateInput, message: '本日以降の日付を選択してください。' };
      }
      if (time === '') {
        return { focus: timeSelect, message: '時間帯を選択してください。' };
      }
      return null;
    }

    /* エラー表示 */
    function showError(field, message) {
      var group = form.querySelector('[data-field="' + field + '"]');
      var text = document.getElementById(field + '-error');
      if (!group || !text) return;
      group.classList.add('is-error');
      text.textContent = message;
      group.querySelectorAll('input, select, textarea').forEach(function (input) {
        input.setAttribute('aria-invalid', 'true');
      });
    }

    /* エラー解除 */
    function clearError(field) {
      var group = form.querySelector('[data-field="' + field + '"]');
      var text = document.getElementById(field + '-error');
      if (!group) return;
      group.classList.remove('is-error');
      if (text) text.textContent = '';
      group.querySelectorAll('[aria-invalid]').forEach(function (input) {
        input.removeAttribute('aria-invalid');
      });
    }
  }

  /* 今日の日付を "YYYY-MM-DD" 形式で返す(端末の現地時間) */
  function getTodayString() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
})();
