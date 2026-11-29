(() => {
  'use strict';

  const PREFIX = 'techaster-ai-v1:';
  const COURSE = document.body.dataset.course || 'INDEX';
  const DB_NAME = 'techaster-learning-progress';
  window.LEARNING_DAY_TITLES = {
    A: ['CAIOの役割・AI経営戦略','LLM比較・選定','生成AIの業務適用','プロンプト設計','業務分析・BPR','RAG導入コンサルティング','AI Agent導入コンサルティング','PoC企画・評価','ROI・TCO・投資対効果','AIガバナンス・セキュリティ','AWS・Azure導入設計','AI導入PMO・ベンダー管理','顧客向けAI提案書','AI Transformation Plan'],
    B: ['LLMの仕組みとモデル選定','Python基礎①','Python基礎②','API・JSON・HTTP','LLMアプリケーション','RAGの基本構造','ベクトル検索','RAGとLLMの連携','AI Agentの基本','LangChain入門','AWS・Azure AI基盤','AIシステム設計・セキュリティ','AI導入PM・PoC管理','顧客向けPoC'],
    C: ['Python環境・プロジェクト構成','Pythonデータ処理','クラス・例外処理','PDF・テキスト・JSON処理','FastAPIによるAPI開発','LLM連携モジュール','Embedding・Chroma','RAG本格実装','LangChainによるRAG','AI Agent・Tool Calling','Streamlit Web UI','API・RAG・画面統合','テスト・品質・運用','総合開発・公開準備'],
  };
  let progressFileHandle = null;
  let noteSaveTimer = null;

  const setStatus = (message, isError = false) => {
    document.querySelectorAll('[data-save-status]').forEach((node) => {
      node.textContent = message;
      node.classList.toggle('is-error', isError);
    });
  };

  const getProgressData = () => {
    const items = {};
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith(PREFIX)) items[key] = localStorage.getItem(key);
      }
    } catch (error) {
      setStatus('ブラウザ保存を利用できません。JSONファイルへ保存してください。', true);
    }
    return {
      product: 'TechAster AI Learning Portal',
      version: 1,
      exportedAt: new Date().toISOString(),
      course: COURSE,
      items,
    };
  };

  const openDatabase = () => new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB is not available'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('settings');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const getStoredHandle = async () => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction('settings', 'readonly').objectStore('settings').get('progress-file');
      request.onsuccess = () => { database.close(); resolve(request.result || null); };
      request.onerror = () => { database.close(); reject(request.error); };
    });
  };

  const storeHandle = async (handle) => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('settings', 'readwrite');
      transaction.objectStore('settings').put(handle, 'progress-file');
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => { database.close(); reject(transaction.error); };
    });
  };

  const writeProgressFile = async (askPermission = false) => {
    if (!progressFileHandle) return false;
    try {
      const permission = askPermission
        ? await progressFileHandle.requestPermission({ mode: 'readwrite' })
        : await progressFileHandle.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted') {
        setStatus('進捗はブラウザに保存済みです。選択したファイルを更新するには「進捗ファイルへ保存」を押してください。');
        return false;
      }
      const writable = await progressFileHandle.createWritable();
      await writable.write(JSON.stringify(getProgressData(), null, 2));
      await writable.close();
      setStatus(`進捗ファイルを更新しました：${progressFileHandle.name}`);
      return true;
    } catch (error) {
      setStatus('選択したファイルを更新できませんでした。もう一度保存先を設定してください。', true);
      return false;
    }
  };

  const downloadProgress = () => {
    const blob = new Blob([JSON.stringify(getProgressData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'techaster-ai-progress.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('進捗JSONをダウンロードしました。');
  };

  const chooseProgressFile = async () => {
    if (!('showSaveFilePicker' in window)) {
      setStatus('このブラウザはファイルの自動更新に対応していません。「JSONをダウンロード」をお使いください。');
      return;
    }
    try {
      progressFileHandle = await window.showSaveFilePicker({
        suggestedName: 'techaster-ai-progress.json',
        types: [{ description: 'JSON progress file', accept: { 'application/json': ['.json'] } }],
      });
      try { await storeHandle(progressFileHandle); } catch (error) { /* In-memory use remains available. */ }
      await writeProgressFile(true);
    } catch (error) {
      if (error.name !== 'AbortError') setStatus('保存先を設定できませんでした。HTTPSで開き、もう一度お試しください。', true);
    }
  };

  const saveProgressFile = async () => {
    if (!progressFileHandle) {
      if (!('showSaveFilePicker' in window)) {
        downloadProgress();
        return;
      }
      await chooseProgressFile();
      return;
    }
    const saved = await writeProgressFile(true);
    if (!saved && !('showSaveFilePicker' in window)) downloadProgress();
  };

  const saveState = (key, value) => {
    try {
      localStorage.setItem(PREFIX + key, value);
      return true;
    } catch (error) {
      setStatus('ブラウザに保存できませんでした。「進捗ファイルへ保存」またはJSONダウンロードをお試しください。', true);
      return false;
    }
  };

  const courseProgress = (course) => {
    let done = 0;
    for (let day = 1; day <= 14; day += 1) {
      try { if (localStorage.getItem(`${PREFIX}${course}-day-${day}`) === '1') done += 1; } catch (error) { /* Ignore unavailable storage. */ }
    }
    return { done, total: 14, percent: Math.round((done / 14) * 100) };
  };

  const lectureProgress = (course) => {
    let done = 0;
    for (let day = 1; day <= 14; day += 1) {
      try { if (localStorage.getItem(`${PREFIX}${course}-lecture-${day}`) === '1') done += 1; } catch (error) { /* Ignore unavailable storage. */ }
    }
    return { done, total: 14, percent: Math.round((done / 14) * 100) };
  };

  // Keep old lesson-completion marks as attendance, then start mastery checks separately.
  try {
    for (const course of ['A', 'B', 'C']) {
      for (let day = 1; day <= 14; day += 1) {
        const oldKey = `${PREFIX}${course}-day-${day}`;
        const lectureKey = `${PREFIX}${course}-lecture-${day}`;
        if (localStorage.getItem(oldKey) === '1' && localStorage.getItem(lectureKey) !== '1') {
          localStorage.setItem(lectureKey, '1');
          localStorage.removeItem(oldKey);
        }
      }
    }
  } catch (error) { /* Keep working if browser storage is unavailable. */ }

  const syncMasteryDays = () => {
    document.querySelectorAll('.mastery-checklist').forEach((section) => {
      const checks = [...section.querySelectorAll('.mastery-check')];
      const certify = section.querySelector('.progress-check');
      if (!certify) return;
      const ready = checks.length > 0 && checks.every((check) => check.checked);
      certify.disabled = !ready;
      if (!ready && certify.checked) {
        certify.checked = false;
        saveState(certify.dataset.key, '0');
      }
      const summary = section.querySelector('[data-mastery-state]');
      if (summary) summary.textContent = ready ? '習得条件を満たしました。最後に「習得済み」をチェックしてください。' : `${checks.filter((check) => check.checked).length}/${checks.length} 項目を確認`;
    });
  };

  const updateProgressUI = () => {
    syncMasteryDays();
    const checks = [...document.querySelectorAll('.progress-check')];
    const done = checks.filter((check) => check.checked).length;
    const percent = checks.length ? Math.round((done / checks.length) * 100) : 0;
    document.querySelectorAll('#progress-fill').forEach((bar) => { bar.style.width = `${percent}%`; });
    document.querySelectorAll('#progress-label').forEach((label) => { label.textContent = `${done}/${checks.length} 項目完了 · ${percent}%`; });
    const overall = ['A', 'B', 'C'].map(courseProgress).reduce((sum, progress) => sum + progress.done, 0);
    document.querySelectorAll('#global-progress-fill').forEach((bar) => { bar.style.width = `${Math.round((overall / 42) * 100)}%`; });
    document.querySelectorAll('#global-progress-label').forEach((label) => { label.textContent = `${overall}/42 DAY 習得済み · ${Math.round((overall / 42) * 100)}%`; });
    document.querySelectorAll('[data-global-ring]').forEach((ring) => { ring.style.setProperty('--ring-progress', `${Math.round((overall / 42) * 100)}%`); ring.setAttribute('aria-valuenow', String(overall)); });
    document.querySelectorAll('[data-global-count]').forEach((label) => { label.textContent = `${overall}`; });
    document.querySelectorAll('[data-sidebar-progress]').forEach((label) => { label.textContent = `${done}/${checks.length} 完了`; });
    document.querySelectorAll('[data-course-card]').forEach((card) => {
      const progress = courseProgress(card.dataset.courseCard);
      const lessons = lectureProgress(card.dataset.courseCard);
      let meter = card.querySelector('.course-progress');
      if (!meter) {
        meter = document.createElement('div');
        meter.className = 'course-progress';
        meter.innerHTML = '<div class="course-progress__label"><span>DAY習得</span><span data-card-count></span></div><div class="progressbar"><span data-card-fill></span></div><p class="lecture-progress-label" data-lecture-count></p>';
        card.querySelector('.btn')?.before(meter);
      }
      meter.querySelector('[data-card-count]').textContent = `${progress.done}/14 · ${progress.percent}%`;
      meter.querySelector('[data-card-fill]').style.width = `${progress.percent}%`;
      meter.querySelector('[data-lecture-count]').textContent = `講義完了 ${lessons.done}/14`;
      const ring = card.querySelector('[data-course-ring]');
      if (ring) { ring.style.setProperty('--ring-progress', `${progress.percent}%`); ring.setAttribute('aria-valuenow', String(progress.done)); ring.querySelector('[data-ring-count]').textContent = `${progress.done}`; }
    });
    document.querySelectorAll('.chapter-nav a[data-day]').forEach((link) => {
      const check = document.querySelector(`#${link.dataset.day} .progress-check`);
      link.classList.toggle('is-done', Boolean(check?.checked));
      if (check?.checked) link.setAttribute('aria-label', `${link.textContent} 完了`);
      else link.removeAttribute('aria-label');
    });
    document.querySelectorAll('[data-next-course]').forEach((node) => {
      const course = node.dataset.nextCourse;
      const titleNode = node.querySelector('[data-next-title]');
      const link = node.querySelector('[data-next-link]');
      const titles = window.LEARNING_DAY_TITLES?.[course] || [];
      const progress = courseProgress(course);
      const next = titles.findIndex((_, index) => {
        try { return localStorage.getItem(`${PREFIX}${course}-day-${index + 1}`) !== '1'; } catch (error) { return true; }
      });
      if (next < 0 || progress.done === 14) {
        if (titleNode) titleNode.textContent = '14日間の学習を完了しました';
        if (link) { link.href = 'portfolio.html'; link.textContent = '成果物を仕上げる →'; }
      } else {
        if (titleNode) titleNode.textContent = `Day ${String(next + 1).padStart(2, '0')} · ${titles[next] || '次の課題'}`;
        if (link) { link.href = `${course === 'A' ? 'A_CAIO' : course === 'B' ? 'B_FDE' : 'C_Engineer'}.html#day${String(next + 1).padStart(2, '0')}`; link.textContent = 'この課題を開く →'; }
      }
      const meter = node.querySelector('[data-next-progress]');
      if (meter) meter.textContent = `${progress.done}/14 日完了 · ${progress.percent}%`;
    });
    document.querySelectorAll('.portfolio-check').forEach((check) => {
      try { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; } catch (error) { /* storage may be unavailable */ }
    });
    const portfolioChecks = [...document.querySelectorAll('.portfolio-check')];
    document.querySelectorAll('[data-portfolio-progress]').forEach((node) => {
      const doneCount = portfolioChecks.filter((check) => check.checked).length;
      node.textContent = `${doneCount}/${portfolioChecks.length} 成果物チェック完了`;
    });
  };

  const buildChapterSidebar = () => {
    const main = document.querySelector('main');
    const chapterNav = main?.querySelector('nav');
    if (!main || !chapterNav) return;

    chapterNav.classList.add('chapter-nav');
    chapterNav.querySelectorAll('a[href^="#day"]').forEach((link) => { link.dataset.day = link.hash.slice(1); });
    const wrapper = document.createElement('div');
    wrapper.className = 'course-layout';
    const sidebar = document.createElement('aside');
    sidebar.className = 'course-sidebar';
    sidebar.innerHTML = '<details open><summary>章立て</summary><p class="sidebar-caption">14日間の学習ガイド</p><p class="sidebar-progress" data-sidebar-progress></p></details>';
    const details = sidebar.querySelector('details');
    const nav = document.createElement('nav');
    nav.className = 'chapter-nav';
    const environmentLink = document.createElement('a');
    environmentLink.href = '#environment';
    environmentLink.textContent = '環境を準備する';
    nav.append(environmentLink);
    chapterNav.querySelectorAll('a').forEach((link) => nav.append(link));
    const completion = [...main.querySelectorAll('.panel h2')].find((heading) => heading.textContent.includes('コース修了判定'))?.closest('.panel');
    if (completion) {
      completion.id = 'course-completion';
      const completionLink = document.createElement('a');
      completionLink.href = '#course-completion';
      completionLink.textContent = '修了判定';
      nav.append(completionLink);
    }
    details.append(nav);
    chapterNav.remove();
    const content = document.createElement('div');
    content.className = 'course-content';
    [...main.children].forEach((child) => {
      if (child === wrapper) return;
      content.append(child);
    });
    wrapper.append(sidebar, content);
    main.replaceChildren(wrapper);

    const chapters = [...document.querySelectorAll('.day')];
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        document.querySelectorAll('.chapter-nav a[data-day]').forEach((link) => {
          if (link.dataset.day === visible.target.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }, { rootMargin: '-12% 0px -70% 0px', threshold: [0, .1, .5] });
      chapters.forEach((chapter) => observer.observe(chapter));
    }
  };

  document.querySelectorAll('.progress-check').forEach((check) => {
    try { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; } catch (error) { /* Keep unchecked when storage is unavailable. */ }
    check.addEventListener('change', () => {
      saveState(check.dataset.key, check.checked ? '1' : '0');
      updateProgressUI();
      void writeProgressFile(false);
    });
  });

  document.querySelectorAll('.lecture-check').forEach((check) => {
    try { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; } catch (error) { /* Keep unchecked when storage is unavailable. */ }
    check.addEventListener('change', () => {
      saveState(check.dataset.key, check.checked ? '1' : '0');
      updateProgressUI();
      void writeProgressFile(false);
    });
  });

  document.querySelectorAll('.mastery-check').forEach((check) => {
    try { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; } catch (error) { /* Keep unchecked when storage is unavailable. */ }
    check.addEventListener('change', () => {
      saveState(check.dataset.key, check.checked ? '1' : '0');
      syncMasteryDays();
      updateProgressUI();
      void writeProgressFile(false);
    });
  });

  document.querySelectorAll('.day-note').forEach((note) => {
    try { note.value = localStorage.getItem(PREFIX + note.dataset.note) || ''; } catch (error) { /* Keep empty when storage is unavailable. */ }
    note.addEventListener('input', () => {
      saveState(note.dataset.note, note.value);
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(() => { void writeProgressFile(false); }, 500);
    });
  });

  document.querySelectorAll('.portfolio-check').forEach((check) => {
    check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1';
    check.addEventListener('change', () => {
      saveState(check.dataset.key, check.checked ? '1' : '0');
      updateProgressUI();
      void writeProgressFile(false);
    });
  });

  window.addEventListener('storage', (event) => {
    if (!event.key?.startsWith(PREFIX)) return;
    document.querySelectorAll('.progress-check').forEach((check) => {
      check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1';
    });
    document.querySelectorAll('.lecture-check, .mastery-check').forEach((check) => {
      check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1';
    });
    document.querySelectorAll('.day-note').forEach((note) => {
      note.value = localStorage.getItem(PREFIX + note.dataset.note) || '';
    });
    updateProgressUI();
  });

  document.querySelectorAll('[data-action="choose-file"]').forEach((button) => button.addEventListener('click', chooseProgressFile));
  document.querySelectorAll('[data-action="save-file"]').forEach((button) => button.addEventListener('click', saveProgressFile));
  document.querySelectorAll('[data-action="export"]').forEach((button) => button.addEventListener('click', downloadProgress));
  document.querySelectorAll('[data-action="import"]').forEach((button) => button.addEventListener('click', () => document.querySelector('#import-file')?.click()));

  const importer = document.querySelector('#import-file');
  importer?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data.items || typeof data.items !== 'object') throw new Error('Invalid progress file');
      for (let index = localStorage.length - 1; index >= 0; index -= 1) {
        const key = localStorage.key(index);
        if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
      }
      Object.entries(data.items).forEach(([key, value]) => {
        if (key.startsWith(PREFIX)) localStorage.setItem(key, String(value));
      });
      document.querySelectorAll('.progress-check').forEach((check) => { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; });
      document.querySelectorAll('.lecture-check, .mastery-check').forEach((check) => { check.checked = localStorage.getItem(PREFIX + check.dataset.key) === '1'; });
      document.querySelectorAll('.day-note').forEach((note) => { note.value = localStorage.getItem(PREFIX + note.dataset.note) || ''; });
      updateProgressUI();
      setStatus('進捗ファイルを読み込みました。');
      await writeProgressFile(false);
    } catch (error) {
      setStatus('JSONを読み込めませんでした。TechAsterの進捗JSONを選んでください。', true);
    }
    event.target.value = '';
  });

  document.querySelectorAll('[data-action="reset"]').forEach((button) => button.addEventListener('click', async () => {
    if (!window.confirm('全コースのチェックと学習メモを削除しますか？')) return;
    try {
      for (let index = localStorage.length - 1; index >= 0; index -= 1) {
        const key = localStorage.key(index);
        if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
      }
      document.querySelectorAll('.progress-check').forEach((check) => { check.checked = false; });
      document.querySelectorAll('.lecture-check, .mastery-check').forEach((check) => { check.checked = false; });
      document.querySelectorAll('.portfolio-check').forEach((check) => { check.checked = false; });
      document.querySelectorAll('.day-note').forEach((note) => { note.value = ''; });
      updateProgressUI();
      setStatus('全コースの進捗とメモをリセットしました。');
      await writeProgressFile(false);
    } catch (error) {
      setStatus('リセットに失敗しました。ブラウザの保存領域を確認してください。', true);
    }
  }));

  buildChapterSidebar();
  updateProgressUI();
  getStoredHandle().then(async (handle) => {
    progressFileHandle = handle;
    if (!handle) return;
    const permission = await handle.queryPermission({ mode: 'readwrite' });
    if (permission === 'granted') setStatus(`自動更新ファイルを使用中：${handle.name}`);
    else setStatus(`保存先は ${handle.name} です。次回更新時に「進捗ファイルへ保存」を押して許可してください。`);
  }).catch(() => { /* Browser storage can be disabled; localStorage and downloads still work. */ });
})();
