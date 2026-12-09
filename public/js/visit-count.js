/*
 * 사이드바 방문자 수 표시 (GoatCounter).
 *
 * GoatCounter 사이트 설정에서 'Allow adding visitor counts on your website' 를
 * 켜야 집계 조회 API 가 열린다. 꺼져 있으면 403 이 오므로, 그때는 블록을
 * 띄우지 않고 조용히 넘어간다. (애드블록에 막히는 경우도 같다)
 *
 * 응답은 최대 4시간 캐시된다. today 숫자가 실시간이 아닌 이유.
 */
(function () {
  'use strict';

  var ENDPOINT = 'https://geol2.goatcounter.com/counter/TOTAL.json';

  /** start 파라미터용 '년-월-일'. 보는 사람의 로컬 날짜 기준이다. */
  function todayParam() {
    var d = new Date();
    var mm = d.getMonth() + 1;
    var dd = d.getDate();
    return d.getFullYear() + '-' + (mm < 10 ? '0' + mm : mm) + '-' + (dd < 10 ? '0' + dd : dd);
  }

  /** 실패를 전부 null 로 모아서 호출한 쪽이 분기 하나로 처리하게 한다. */
  function readCount(url, done) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);

    xhr.onload = function () {
      if (xhr.status !== 200) {
        done(null);
        return;
      }
      try {
        done(JSON.parse(xhr.responseText).count);
      } catch (e) {
        done(null);
      }
    };
    xhr.onerror = function () {
      done(null);
    };

    xhr.send();
  }

  document.addEventListener('DOMContentLoaded', function () {
    // layout.html 은 app.js 가 DOMContentLoaded 에서 동기로 끼워넣는다.
    // app.js 가 먼저 로드되므로 이 시점엔 이미 DOM 에 들어와 있다.
    var box = document.getElementById('visit-count');
    if (!box) {
      return;
    }

    var pending = 2;
    var counts = {};

    function fill(key, value) {
      counts[key] = value;
      if (--pending > 0) {
        return;
      }
      if (counts.today === null && counts.total === null) {
        return;
      }
      document.getElementById('visit-today').textContent = counts.today === null ? '?' : counts.today;
      document.getElementById('visit-total').textContent = counts.total === null ? '?' : counts.total;
      box.classList.add('is-ready');
    }

    readCount(ENDPOINT + '?start=' + todayParam(), function (v) { fill('today', v); });
    readCount(ENDPOINT, function (v) { fill('total', v); });
  });
})();
