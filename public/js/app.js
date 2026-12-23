/*
 * Geol Diary
 *
 * 글을 추가할 때는 아래 CONTENTS 배열만 고치면 된다.
 *
 *   { name: '표시할 이름', file: 'posts 안의 파일명' }        -> 클릭하면 본문에 로드
 *   { name: '표시할 이름', children: [ ... ] }               -> 접히는 상위 목차 (깊이 제한 없음)
 *   { name: '표시할 이름', file: '...', children: [ ... ] }  -> 둘 다 가능
 */
(function () {
  'use strict';

  var CONTENTS = [
    {
      name: 'Project',
      file: 'project-20241101.html'
    },
    {
      name: 'Linear Algebra',
      children: [
        { name: '1. 벡터', file: '20261027.html' },
        { name: '2. 가우스 소거법과 LU', file: '20250201.html' },
        { name: '3. 선형결합과 span', file: '20261223.html' }
      ]
    },
    {
      name: 'SQL',
      children: [
        { name: '1. 데이터 모델링 — 엔터티와 관계', file: 'sql/20261223.html' },
        { name: '2. 식별자와 정규화', file: 'sql/20261223-2.html' },
        { name: '3. SELECT 와 WHERE', file: 'sql/20261223-3.html' },
        { name: '4. 함수와 NULL', file: 'sql/20261223-4.html' },
        { name: '5. 조인', file: 'sql/20261223-5.html' },
        { name: '6. 서브쿼리와 집합 연산', file: 'sql/20261223-6.html' },
        { name: '7. 그룹 함수와 윈도우 함수', file: 'sql/20261223-7.html' },
        { name: '8. 계층형 질의와 PIVOT', file: 'sql/20261223-8.html' },
        { name: '9. 트랜잭션 · 권한 · 절차형 SQL', file: 'sql/20261223-9.html' }
      ]
    },
    {
      name: 'LLM',
      children: [
        { name: '텍스트 데이터 다루기', file: 'llm/20260818.html' }
      ]
    },
    {
      name: 'Vector DB',
      children: [
        { name: '1. 벡터 DB란 무엇인가', file: 'vectordb/20261211.html' },
        { name: '2. 인덱스가 왜 필요한가', file: 'vectordb/20261221.html' },
        { name: '3. IVF — 구역으로 나누기', file: 'vectordb/20261221-2.html' },
        { name: '4. HNSW — 그래프로 걷기', file: 'vectordb/20261221-3.html' },
        { name: '5. 메모리와 양자화', file: 'vectordb/20261223.html' }
      ]
    },
    {
      name: 'Jenkins',
      children: [
        { name: '개발서버 자동 테스트 구성', file: 'jenkins/20261023.html' },
        { name: 'E2E Job 상세 구성', file: 'jenkins/20261027.html' }
      ]
    },
    {
      name: 'Posts',
      children: []
    }
  ];

  var POSTS_PATH = './posts/';

  var els = {};
  var activeLink = null;

  /* ------------------------------------------------------------ partial */

  /**
   * data-include-path 를 가진 요소를 해당 파일의 내용으로 치환한다.
   * 조각(partial)은 doctype/head/body 없이 마크업만 담고 있어야 한다.
   */
  function includePartials() {
    var holders = document.querySelectorAll('[data-include-path]');

    Array.prototype.forEach.call(holders, function (el) {
      var path = el.dataset.includePath;
      if (!path) {
        return;
      }

      var xhr = new XMLHttpRequest();
      // 뒤따르는 초기화가 삽입된 마크업에 의존하므로 동기로 읽는다.
      xhr.open('GET', path, false);
      xhr.send();

      if (xhr.status === 200) {
        el.outerHTML = xhr.responseText;
      } else {
        el.innerHTML = '<p class="content-status">Failed to load layout.</p>';
      }
    });
  }

  /* -------------------------------------------------------------- index */

  function createLeaf(item) {
    var a = document.createElement('a');
    a.href = 'javascript:void(0);';
    a.textContent = item.name;
    a.addEventListener('click', function () {
      setActive(a);
      loadContent(item.file, item.name);
    });
    return a;
  }

  function createBranch(item) {
    var branch = document.createElement('span');
    branch.className = 'index-branch is-collapsed';
    branch.appendChild(document.createTextNode(item.name));
    branch.addEventListener('click', function () {
      branch.classList.toggle('is-collapsed');
    });
    return branch;
  }

  function createTree(items) {
    var ul = document.createElement('ul');

    items.forEach(function (item) {
      var li = document.createElement('li');

      if (item.children) {
        li.appendChild(createBranch(item));

        if (item.children.length) {
          li.appendChild(createTree(item.children));
        } else {
          var empty = document.createElement('ul');
          var emptyLi = document.createElement('li');
          var emptySpan = document.createElement('span');
          emptySpan.className = 'index-empty content-status';
          emptySpan.textContent = '(준비 중)';
          emptyLi.appendChild(emptySpan);
          empty.appendChild(emptyLi);
          li.appendChild(empty);
        }
      } else if (item.file) {
        li.appendChild(createLeaf(item));
      } else {
        li.textContent = item.name;
      }

      ul.appendChild(li);
    });

    return ul;
  }

  function renderIndex() {
    if (!els.indexTree) {
      return;
    }
    els.indexTree.innerHTML = '';

    var tree = createTree(CONTENTS);
    while (tree.firstChild) {
      els.indexTree.appendChild(tree.firstChild);
    }
  }

  function setActive(link) {
    if (activeLink) {
      activeLink.classList.remove('is-active');
    }
    activeLink = link;
    if (activeLink) {
      activeLink.classList.add('is-active');
    }
  }

  /* ------------------------------------------------------------ content */

  function setTitle(text) {
    if (els.contentTitle) {
      els.contentTitle.textContent = text;
    }
  }

  function loadContent(file, title) {
    if (!els.contentBody || !file) {
      return;
    }

    setTitle(title || 'Contents');
    els.contentBody.innerHTML = '<p class="content-status">Loading...</p>';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', POSTS_PATH + file, true);
    xhr.onload = function () {
      if (xhr.status === 200) {
        els.contentBody.innerHTML = xhr.responseText;
        window.scrollTo(0, 0);
      } else {
        els.contentBody.innerHTML = '<p class="content-status">Error loading content.</p>';
      }
    };
    xhr.onerror = function () {
      els.contentBody.innerHTML = '<p class="content-status">Error loading content.</p>';
    };
    xhr.send();
  }

  function showHome() {
    setActive(null);
    setTitle('Home');

    var template = document.getElementById('home-template');
    if (els.contentBody && template) {
      els.contentBody.innerHTML = '';
      els.contentBody.appendChild(template.content.cloneNode(true));
    }
  }

  /* --------------------------------------------------------------- init */

  function bindSidebarToggle() {
    var button = document.querySelector('.sidebar-toggle');
    if (!button || !els.indexTitle) {
      return;
    }
    button.addEventListener('click', function () {
      els.indexTitle.classList.toggle('is-collapsed');
    });
  }

  function init() {
    els.indexTree = document.getElementById('index-tree');
    els.indexTitle = document.getElementById('index-title');
    els.contentTitle = document.getElementById('content-title');
    els.contentBody = document.getElementById('content-body');

    renderIndex();
    bindSidebarToggle();
    showHome();

    // 상단 About. 사이드바 목차에는 넣지 않고 헤더에서만 연다.
    var about = document.getElementById('nav-about');
    if (about) {
      about.addEventListener('click', function () {
        setActive(null);              // 사이드바 목차의 선택 표시를 지운다
        loadContent('about.html', 'About');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    includePartials();
    init();
  });

  // posts/*.html 안에서 직접 호출할 수 있도록 남겨둔다.
  window.loadContent = loadContent;
})();
