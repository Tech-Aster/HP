// ========== 株式会社テックアスター — script.js ==========


// ========== 1. ヘッダースクロール ==========
function initHeroStars() {
    const sky = document.querySelector('.hero-sky');
    if (!sky) return;

    const colors = [
        { fill: '#ff7043', glow: 'rgba(255, 112, 67, 0.9)' },
        { fill: '#f43f5e', glow: 'rgba(244, 63, 94, 0.9)' },
        { fill: '#ffffff', glow: 'rgba(255, 255, 255, 0.9)' },
        { fill: '#c084fc', glow: 'rgba(192, 132, 252, 0.9)' }
    ];
    const shapes = [
        { points: 4, inner: 0.16, scaleX: 0.72, scaleY: 1.5 },
        { points: 4, inner: 0.32, scaleX: 1, scaleY: 1 },
        { points: 5, inner: 0.42, scaleX: 1, scaleY: 1 },
        { points: 6, inner: 0.38, scaleX: 1, scaleY: 1 },
        { points: 8, inner: 0.5, scaleX: 1, scaleY: 1 },
        { points: 10, inner: 0.58, scaleX: 1, scaleY: 1 }
    ];
    const namespace = 'http://www.w3.org/2000/svg';
    const connectionLayer = document.createElementNS(namespace, 'svg');
    connectionLayer.setAttribute('class', 'hero-sky__connections');
    connectionLayer.setAttribute('viewBox', '0 0 100 100');
    connectionLayer.setAttribute('preserveAspectRatio', 'none');
    connectionLayer.setAttribute('aria-hidden', 'true');
    connectionLayer.setAttribute('focusable', 'false');
    sky.appendChild(connectionLayer);

    const createStarShape = shape => {
        const vertices = [];
        for (let i = 0; i < shape.points * 2; i++) {
            const angle = (i * Math.PI) / shape.points - Math.PI / 2;
            const radius = i % 2 === 0 ? 50 : 50 * shape.inner;
            vertices.push(`${(50 + Math.cos(angle) * radius).toFixed(1)}% ${(50 + Math.sin(angle) * radius).toFixed(1)}%`);
        }
        return `polygon(${vertices.join(', ')})`;
    };
    const randomBetween = (min, max) => min + Math.random() * (max - min);
    const starCount = 36;
    const stars = [];
    const connections = [];
    const pointer = { x: 0.5, y: 0.5 };
    const hero = sky.closest('.hero-section');
    if (hero) {
        hero.addEventListener('pointermove', event => {
            const bounds = hero.getBoundingClientRect();
            pointer.x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
            pointer.y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
        }, { passive: true });
        hero.addEventListener('pointerleave', () => {
            pointer.x = 0.5;
            pointer.y = 0.5;
        }, { passive: true });
    }
    const headerHeight = document.querySelector('.header')?.getBoundingClientRect().height || 100;
    const minStarY = Math.min(42, Math.max(14, ((headerHeight + 20) / sky.clientHeight) * 100));
    for (let i = 0; i < starCount; i++) {
        const star = document.createElement('span');
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const color = colors[Math.floor(Math.random() * colors.length)];
        const depth = Math.random();
        const radius = randomBetween(1.6, 2.7) + depth * 2.2;
        const x = randomBetween(2, 98);
        const y = randomBetween(minStarY, 98);
        star.className = `hero-sky__star ${depth < 0.34 ? 'hero-sky__star--far' : depth > 0.7 ? 'hero-sky__star--near' : 'hero-sky__star--mid'}`;
        star.style.setProperty('--star-x', `${x}%`);
        star.style.setProperty('--star-y', `${y}%`);
        star.style.setProperty('--star-size-x', `${(radius * 2 * shape.scaleX).toFixed(2)}px`);
        star.style.setProperty('--star-size-y', `${(radius * 2 * shape.scaleY).toFixed(2)}px`);
        star.style.setProperty('--star-shape', createStarShape(shape));
        star.style.setProperty('--star-color', color.fill);
        star.style.setProperty('--star-glow-color', color.glow);
        star.style.filter = `${depth < 0.34 ? 'blur(.35px) ' : ''}drop-shadow(0 0 ${2 + depth * 4}px ${color.glow})`;
        stars.push({
            x,
            y,
            depth,
            element: star,
            phase: randomBetween(0, Math.PI * 2),
            speed: randomBetween(0.65, 1.2),
            opacity: 0
        });
        sky.appendChild(star);
    }

    const order = stars.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    const addConnection = (from, to) => {
        const line = document.createElementNS(namespace, 'line');
        const color = colors[Math.floor(Math.random() * colors.length)];
        line.setAttribute('x1', from.x.toFixed(2));
        line.setAttribute('y1', from.y.toFixed(2));
        line.setAttribute('x2', to.x.toFixed(2));
        line.setAttribute('y2', to.y.toFixed(2));
        line.setAttribute('stroke', color.fill);
        const depth = (from.depth + to.depth) / 2;
        line.setAttribute('stroke-width', (0.2 + depth * 0.3).toFixed(2));
        line.setAttribute('vector-effect', 'non-scaling-stroke');
        line.setAttribute('class', 'hero-sky__connection');
        line.style.filter = `drop-shadow(0 0 1px ${color.glow})`;
        line.style.opacity = '0';
        const connection = { from, to, depth, element: line };
        connections.push(connection);
        connectionLayer.appendChild(line);
    };
    for (let i = 0; i < order.length; i++) {
        addConnection(stars[order[i]], stars[order[(i + 1) % order.length]]);
        if (i < order.length / 2) addConnection(stars[order[i]], stars[order[i + order.length / 2]]);
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stars.forEach(star => { star.element.style.opacity = (0.28 + star.depth * 0.52).toFixed(3); });
        connections.forEach(connection => { connection.element.style.opacity = (0.12 + connection.depth * 0.2).toFixed(3); });
        return;
    }

    const animate = timestamp => {
        const elapsed = timestamp / 1000;
        const width = sky.clientWidth || 1;
        const height = sky.clientHeight || 1;
        stars.forEach(star => {
            const wave = (Math.sin(elapsed * star.speed + star.phase) + 1) / 2;
            star.opacity = Math.max(0, (wave - 0.12) / 0.88) * (0.28 + star.depth * 0.72);
            star.element.style.opacity = star.opacity.toFixed(3);
            const offsetX = (pointer.x - 0.5) * star.depth * 4.8;
            const offsetY = (pointer.y - 0.5) * star.depth * 4.8;
            star.element.style.transform = `translate(calc(-50% + ${((offsetX / 100) * width).toFixed(2)}px), calc(-50% + ${((offsetY / 100) * height).toFixed(2)}px)) scale(${(0.42 + star.depth * 1.05).toFixed(2)})`;
        });
        connections.forEach(connection => {
            const fromX = connection.from.x + (pointer.x - 0.5) * connection.from.depth * 4.8;
            const fromY = connection.from.y + (pointer.y - 0.5) * connection.from.depth * 4.8;
            const toX = connection.to.x + (pointer.x - 0.5) * connection.to.depth * 4.8;
            const toY = connection.to.y + (pointer.y - 0.5) * connection.to.depth * 4.8;
            connection.element.setAttribute('x1', fromX.toFixed(2));
            connection.element.setAttribute('y1', fromY.toFixed(2));
            connection.element.setAttribute('x2', toX.toFixed(2));
            connection.element.setAttribute('y2', toY.toFixed(2));
            connection.element.style.opacity = (Math.min(connection.from.opacity, connection.to.opacity) * (0.2 + connection.depth * 0.25)).toFixed(3);
        });
        requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
}

function initRepresentativeNetwork() {
    const svg = document.querySelector('.representative-intro__network');
    if (!svg) return;

    const namespace = 'http://www.w3.org/2000/svg';
    const starsGroup = svg.querySelector('.representative-intro__stars');
    const connectionsGroup = svg.querySelector('.representative-intro__connections');
    if (!starsGroup || !connectionsGroup) return;

    const colors = [
        { fill: '#ff7043', glow: 'rgba(255, 112, 67, 0.9)' },
        { fill: '#f43f5e', glow: 'rgba(244, 63, 94, 0.9)' },
        { fill: '#ffffff', glow: 'rgba(255, 255, 255, 0.9)' },
        { fill: '#c084fc', glow: 'rgba(192, 132, 252, 0.9)' }
    ];
    const shapes = [
        { points: 4, inner: 0.16, scaleX: 0.72, scaleY: 1.5 },
        { points: 4, inner: 0.32, scaleX: 1, scaleY: 1 },
        { points: 5, inner: 0.42, scaleX: 1, scaleY: 1 },
        { points: 6, inner: 0.38, scaleX: 1, scaleY: 1 },
        { points: 8, inner: 0.5, scaleX: 1, scaleY: 1 },
        { points: 10, inner: 0.58, scaleX: 1, scaleY: 1 }
    ];
    const randomBetween = (min, max) => min + Math.random() * (max - min);
    const createStarPath = (shape, radius) => {
        const coordinates = [];
        for (let i = 0; i < shape.points * 2; i++) {
            const angle = (i * Math.PI) / shape.points - Math.PI / 2;
            const pointRadius = radius * (i % 2 === 0 ? 1 : shape.inner);
            const x = Math.cos(angle) * pointRadius * shape.scaleX;
            const y = Math.sin(angle) * pointRadius * shape.scaleY;
            coordinates.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
        }
        return `${coordinates.join(' ')} Z`;
    };

    const stars = Array.from({ length: 36 }, () => {
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const color = colors[Math.floor(Math.random() * colors.length)];
        const x = randomBetween(14, 806);
        const y = randomBetween(12, 148);
        const radius = randomBetween(2.4, 4.2);
        const element = document.createElementNS(namespace, 'path');

        element.setAttribute('class', 'representative-intro__star');
        element.setAttribute('d', createStarPath(shape, radius));
        element.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
        element.setAttribute('fill', color.fill);
        element.style.filter = `drop-shadow(0 0 4px ${color.glow})`;
        element.style.opacity = '0';
        starsGroup.appendChild(element);

        return {
            x,
            y,
            element,
            phase: randomBetween(0, Math.PI * 2),
            speed: randomBetween(0.65, 1.2),
            opacity: 0
        };
    });

    const order = stars.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }

    const connections = [];
    for (let i = 0; i < order.length; i++) {
        const from = stars[order[i]];
        const to = stars[order[(i + 1) % order.length]];
        const line = document.createElementNS(namespace, 'line');
        line.setAttribute('x1', from.x.toFixed(2));
        line.setAttribute('y1', from.y.toFixed(2));
        line.setAttribute('x2', to.x.toFixed(2));
        line.setAttribute('y2', to.y.toFixed(2));
        line.style.opacity = '0';
        connectionsGroup.appendChild(line);
        connections.push({ element: line, from, to });
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stars.forEach(star => { star.element.style.opacity = '0.8'; });
        connections.forEach(connection => { connection.element.style.opacity = '0.28'; });
        return;
    }

    const animate = timestamp => {
        const elapsed = timestamp / 1000;
        stars.forEach(star => {
            const wave = (Math.sin(elapsed * star.speed + star.phase) + 1) / 2;
            star.opacity = Math.max(0, (wave - 0.12) / 0.88);
            star.element.style.opacity = star.opacity.toFixed(3);
        });
        connections.forEach(connection => {
            const opacity = Math.min(connection.from.opacity, connection.to.opacity) * 0.45;
            connection.element.style.opacity = opacity.toFixed(3);
        });
        requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
}

function initHeader() {
    const header = document.getElementById('header');
    if (!header || header.classList.contains('header--scrolled')) return;
    window.addEventListener('scroll', () => {
        header.classList.toggle('header--scrolled', window.scrollY > 30);
    }, { passive: true });
}

// ========== 2. アクティブナビ ==========
function initActiveNav() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.navbar__menu a[href^="#"]');
    if (!sections.length || !navLinks.length) return;

    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                navLinks.forEach(a => {
                    a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
                });
            }
        });
    }, { threshold: 0.4 });

    sections.forEach(s => obs.observe(s));
}

// ========== 3. フェードインObserver ==========
function initFadeIn() {
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.fade-in').forEach(el => obs.observe(el));
}


// ========== 4. ハンバーガーメニュー ==========
function initMobileNav() {
    const toggle = document.getElementById('navToggle');
    const navbar = document.querySelector('.navbar');
    const menu = document.getElementById('primaryNav');
    if (!toggle || !navbar || !menu) return;

    toggle.addEventListener('click', () => {
        const open = navbar.classList.toggle('navbar--open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'ナビゲーションを閉じる' : 'ナビゲーションを開く');
        if (open) {
            const first = menu.querySelector('a');
            if (first) first.focus();
        }
    });

    menu.addEventListener('click', e => {
        if (e.target.closest('a')) {
            navbar.classList.remove('navbar--open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'ナビゲーションを開く');
        }
    });

    document.addEventListener('click', e => {
        if (!navbar.contains(e.target) && navbar.classList.contains('navbar--open')) {
            navbar.classList.remove('navbar--open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'ナビゲーションを開く');
        }
    });
}

function initAIDropdown() {
    document.querySelectorAll('.navbar__dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.navbar__dropdown-toggle');
        if (!toggle) return;

        toggle.addEventListener('click', () => {
            const open = dropdown.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', String(open));
        });

        dropdown.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                dropdown.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.focus();
            }
        });

        dropdown.querySelectorAll('.navbar__submenu a').forEach(link => {
            link.addEventListener('click', () => {
                dropdown.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
            });
        });
    });
}

// ========== 5. スムーススクロール ==========
function initSmoothScroll() {
    const OFFSET = 80;
    document.addEventListener('click', e => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        const id = link.getAttribute('href').slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        const targetOffset = id === 'recruitment-fields-title' ? 128 : OFFSET;
        const top = target.getBoundingClientRect().top + window.scrollY - targetOffset;
        window.scrollTo({ top, behavior: 'smooth' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
    });
}



// ========== 6. フォーム処理 ==========
const MIN_FILL_SECONDS = 5;
let formLoadTime = 0;

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
    if (!phone.trim()) return true;
    return /^[\d\-+() ]+$/.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

function showFormMessage(msg, type, autoHide) {
    const el = document.getElementById('form-message');
    if (!el) return;
    el.textContent = msg;
    el.className = `form-message ${type}`;
    el.hidden = false;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (autoHide) setTimeout(() => { el.hidden = true; }, 8000);
}

// 必須項目・形式のチェック(問題があればメッセージを返す)
function validateContactForm(form, data) {
    const text = key => (data.get(key) || '').trim();
    if (!text('company_name')) return '企業名を入力してください。';
    if (!text('contact_name')) return 'ご担当者名を入力してください。';
    if (!validateEmail(text('email'))) return '有効なメールアドレスを入力してください。';
    if (!validatePhone(text('phone'))) return '有効な電話番号を入力してください。';
    if (!text('service_type')) return 'ご相談内容を選択してください。';
    if (!text('message')) return 'お問い合わせ内容を入力してください。';
    if (!form.privacy_agree.checked) return 'プライバシーポリシーへの同意が必要です。';
    return '';
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const data = new FormData(form);

    // ボット対策①：人には見えない欄が埋まっていたら送信しない
    if (data.get('_gotcha')) return;

    const error = validateContactForm(form, data);
    if (error) {
        showFormMessage(error, 'error');
        return;
    }

    // ボット対策②：表示直後の送信は待ってもらう(理由を表示する)
    const elapsed = (Date.now() - formLoadTime) / 1000;
    if (elapsed < MIN_FILL_SECONDS) {
        showFormMessage('入力内容を確認しています。数秒おいて、もう一度「送信する」を押してください。', 'error');
        return;
    }

    const btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = '送信中...'; }

    try {
        const res = await fetch(form.action, {
            method: 'POST',
            body: data,
            headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
            showFormMessage('お問い合わせを受け付けました。内容を確認し、ご連絡します。', 'success', true);
            form.reset();
            formLoadTime = Date.now();
        } else {
            showFormMessage('送信できませんでした。お手数ですが、info@techaster.com へ直接ご連絡ください。', 'error');
        }
    } catch {
        showFormMessage('送信できませんでした。お手数ですが、info@techaster.com へ直接ご連絡ください。', 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = '送信する'; }
    }
}

function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;
    formLoadTime = Date.now();
    form.addEventListener('submit', handleFormSubmit);
}

// ========== 7. 初期化 ==========
document.addEventListener('DOMContentLoaded', () => {
    initHeroStars();
    initRepresentativeNetwork();
    initHeader();
    initActiveNav();
    initFadeIn();
    initMobileNav();
    initAIDropdown();
    initSmoothScroll();
    initForm();
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { validateEmail, validatePhone };
}
