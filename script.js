document.addEventListener('DOMContentLoaded', () => {

    /* ---------- Navbar scrolled state ---------- */
    const navbar = document.querySelector('.navbar');
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- Mobile menu ---------- */
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    const closeMenu = () => {
        navToggle.classList.remove('open');
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    };
    navToggle.addEventListener('click', () => {
        const open = navToggle.classList.toggle('open');
        navLinks.classList.toggle('open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
    });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

    /* ---------- Language toggle (default EN / KO) ---------- */
    const langBtn = document.getElementById('langToggle');
    const i18nEls = document.querySelectorAll('[data-ko]');
    // Capture the original English markup once
    i18nEls.forEach(el => { el.dataset.en = el.innerHTML.trim(); });

    const applyLang = (lang) => {
        i18nEls.forEach(el => {
            el.innerHTML = lang === 'ko' ? el.dataset.ko : el.dataset.en;
        });
        document.documentElement.lang = lang;
        langBtn.textContent = lang === 'ko' ? 'EN' : 'KO';
        try { localStorage.setItem('c2e_lang_v2', lang); } catch (e) {}
        if (typeof window.c2eOnLang === 'function') window.c2eOnLang(lang);
    };

    let currentLang = 'en';
    try { currentLang = localStorage.getItem('c2e_lang_v2') || 'en'; } catch (e) {}
    applyLang(currentLang);

    langBtn.addEventListener('click', () => {
        currentLang = currentLang === 'ko' ? 'en' : 'ko';
        applyLang(currentLang);
        if (detailOpen) openDetail(detailOpen);
        renderDday();
    });

    /* ---------- Scroll reveal ---------- */
    const reveals = document.querySelectorAll('.reveal');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                if (entry.target.id === 'history' && window._c2eMap) {
                    setTimeout(() => window._c2eMap.invalidateSize(), 350);
                }
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    reveals.forEach(el => revealObserver.observe(el));

    /* ---------- Stats counter ---------- */
    const stats = document.querySelectorAll('.stat-num');
    const statObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const target = parseInt(el.dataset.count, 10);
            if (el.dataset.plain === 'true') {
                el.textContent = target;
            } else {
                let cur = 0;
                const step = Math.max(1, Math.ceil(target / 40));
                const tick = () => {
                    cur = Math.min(target, cur + step);
                    el.textContent = cur;
                    if (cur < target) requestAnimationFrame(tick);
                };
                tick();
            }
            statObserver.unobserve(el);
        });
    }, { threshold: 0.6 });
    stats.forEach(el => statObserver.observe(el));

    /* ---------- Journey map + timeline ---------- */
    // type: 'dive' (🤿) or 'snow' (🏂 ski/snowboard)
    const tours = [
        { date: '2018.07', place: 'Anilao', country: 'Philippines', type: 'dive', lat: 13.76, lng: 120.90 },
        { date: '2019.02', place: 'Sabang', country: 'Philippines', type: 'dive', lat: 13.52, lng: 120.96 },
        { date: '2019.06', place: 'Palau', country: 'Palau', type: 'dive', lat: 7.34, lng: 134.48 },
        { date: '2019.10', place: 'Bohol', country: 'Philippines', type: 'dive', lat: 9.85, lng: 124.14 },
        { date: '2020.01', place: 'Liloan', country: 'Philippines', type: 'dive', lat: 10.40, lng: 123.99 },
        { date: '2022.08', place: 'Anilao', country: 'Philippines', type: 'dive', lat: 13.76, lng: 120.90 },
        { date: '2022.12', place: 'Bohol', country: 'Philippines', type: 'dive', lat: 9.85, lng: 124.14 },
        { date: '2023.08', place: 'Malapascua', country: 'Philippines', type: 'dive', lat: 11.32, lng: 124.12 },
        { date: '2024.06', place: 'Bohol', country: 'Philippines', type: 'dive', lat: 9.85, lng: 124.14 },
        { date: '2024.12', place: 'Malapascua', country: 'Philippines', type: 'dive', lat: 11.32, lng: 124.12 },
        { date: '2025.03', place: 'Okinawa', country: 'Japan', type: 'dive', lat: 26.34, lng: 127.80 },
        { date: '2025.08', place: 'Ishigaki', country: 'Japan', type: 'dive', lat: 24.34, lng: 124.16 },
        { date: '2026.02', place: 'Niseko', country: 'Japan', type: 'snow', lat: 42.80, lng: 140.69 },
        { date: '2026.05', place: 'Sabang', country: 'Philippines', type: 'dive', lat: 13.52, lng: 120.96 },
        { date: '2026.10', place: 'Manado', country: 'Indonesia', type: 'dive', detail: 'manado', logbook: true, lat: 1.49, lng: 124.84 },
        { date: '2027.02', dateFull: '2027.02.19', place: 'Zao Onsen', country: 'Japan', type: 'snow', upcoming: true, next: true, detail: 'zao', lat: 38.16, lng: 140.44 },
    ];
    const iconFor = (type) => (type === 'snow' ? '🏂' : '🤿');

    const timelineEl = document.getElementById('journeyTimeline');
    const mapEl = document.getElementById('journeyMap');
    let markersByKey = {};

    // Build timeline items (newest first)
    [...tours].reverse().forEach(t => {
        const key = `${t.lat},${t.lng}`;
        const item = document.createElement('div');
        item.className = 'journey-item' + (t.upcoming ? ' upcoming' : '');
        item.dataset.key = key;
        const badge = t.next ? '<span class="j-next">NEXT</span>'
            : (t.upcoming ? '<span class="j-next planned">PLANNED</span>' : '');
        item.innerHTML =
            `<span class="j-icon">${iconFor(t.type)}</span>` +
            `<span class="j-date">${t.date}</span>` +
            `<span class="j-place">${t.place} ${badge}</span>` +
            `<span class="j-country">${t.country}</span>` +
            (t.detail ? `<span class="j-btns"><button class="j-detail-btn" data-detail="${t.detail}">Itinerary <span class="j-detail-arrow" aria-hidden="true">&#8594;</span></button>` +
                (t.logbook ? `<button class="j-detail-btn j-log-btn" data-detail="${t.detail}Log">Logbook</button>` : '') + `</span>` : '');
        timelineEl.appendChild(item);
    });

    // Detail (itinerary) buttons
    timelineEl.querySelectorAll('.j-detail-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openDetail(btn.dataset.detail);
        });
    });

    if (typeof L !== 'undefined' && mapEl) {
        const map = L.map(mapEl, { scrollWheelZoom: false, attributionControl: true });
        window._c2eMap = map;

        // Esri dark canvas (free, no API key required)
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri', maxZoom: 16,
        }).addTo(map);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 16,
        }).addTo(map);

        const pinIcon = (t) => L.divIcon({
            className: '',
            html: `<div class="c2e-pin ${t.upcoming ? 'next' : (t.type === 'snow' ? 'snow' : '')}"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
        });

        const bounds = [];
        [...tours].forEach(t => {
            const key = `${t.lat},${t.lng}`;
            bounds.push([t.lat, t.lng]);
            if (markersByKey[key]) return;
            const m = L.marker([t.lat, t.lng], { icon: pinIcon(t) })
                .addTo(map)
                .bindPopup(`<b>${iconFor(t.type)} ${t.place}</b><br>${t.country}` +
                    (t.upcoming ? `<br><span style="color:#ffd166">${t.next ? 'Next tour' : 'Planned'} · ${t.dateFull || t.date}</span>` : ''));
            m.on('click', () => setActive(key, false));
            markersByKey[key] = m;
        });

        map.fitBounds(bounds, { padding: [45, 45] });

        function setActive(key, fly = true) {
            document.querySelectorAll('.journey-item').forEach(it => {
                it.classList.toggle('active', it.dataset.key === key);
            });
            const active = document.querySelector(`.journey-item[data-key="${key}"]`);
            if (active) active.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            const m = markersByKey[key];
            if (m) {
                if (fly) map.flyTo(m.getLatLng(), 7, { duration: 0.8 });
                m.openPopup();
            }
        }

        timelineEl.querySelectorAll('.journey-item').forEach(item => {
            item.addEventListener('click', () => setActive(item.dataset.key, true));
        });
    }

    /* ---------- Tour detail modal (itinerary) ---------- */
    const detailModal = document.getElementById('detailModal');
    const detailBody = document.getElementById('detailBody');
    let detailOpen = null;

    // Prep checklist (rendered inside the modal's 준비물 tab, saved per browser)
    const CK = 'c2e_check_manado';
    const checkItems = [
        { id: 'passport', label: '여권 (유효기간 6개월 이상)' },
        { id: 'evoa', label: 'e-VOA 온라인 발급' },
        { id: 'edecl', label: 'All Indonesia 전자신고 (입국 72h 전)' },
        { id: 'ticket', label: '왕복 항공권 (ZE535 / ZE536)' },
        { id: 'log', label: '다이빙 로그북 · 자격증 카드' },
        { id: 'gear', label: '다이빙 장비 (자가 장비)' },
        { id: 'suit', label: '3mm 슈트 / 래시가드' },
        { id: 'computer', label: '다이브 컴퓨터' },
        { id: 'cash', label: 'USD 현금 (잔금 $1,000)' },
        { id: 'meds', label: '상비약 · 멀미약' },
        { id: 'sun', label: '자외선차단제' },
        { id: 'adapter', label: '멀티 어댑터 (C타입)' },
        { id: 'etc', label: '방수팩 · 보조배터리' },
    ];
    let checked = {};
    try { checked = JSON.parse(localStorage.getItem(CK) || '{}'); } catch (e) {}
    const saveChecks = () => { try { localStorage.setItem(CK, JSON.stringify(checked)); } catch (e) {} };
    const checklistItemsHtml = () => checkItems.map(i =>
        `<li class="check-item ${checked[i.id] ? 'done' : ''}" data-id="${i.id}">` +
        `<span class="check-box">${checked[i.id] ? '✓' : ''}</span>` +
        `<span class="check-label">${i.label}</span></li>`).join('');
    const checkDone = () => checkItems.filter(i => checked[i.id]).length;
    const updateCheckProgress = () => {
        const el = detailBody.querySelector('.check-progress');
        if (el) el.textContent = `${checkDone()} / ${checkItems.length}`;
    };

    function openLogbook() {
        if (!detailModal) return;
        const boats = [
            { boat: 'Boat 2', guide: 'Jay', date: '2026.10.04', dives: [
                { ko: '후쿠이', en: 'Fukui', depth: 25, min: 45, temp: 28, t: '10:00–10:45', life: [['거북복', 'Boxfish'], ['곰치', 'Moray Eel'], ['대모거북', 'Hawksbill Turtle'], ['라이언피시', 'Lionfish'], ['바다거북', 'Sea Turtle'], ['파이프피시', 'Pipefish']] },
                { ko: '레쿠안 3', en: 'Lekuan 3', depth: 25, min: 65, temp: 29, t: '12:00–13:05', life: [['가든일', 'Garden Eel'], ['고등어', 'Indian Mackerel'], ['나비고기', 'Butterflyfish'], ['레드투스 트리거', 'Redtooth Triggerfish'], ['바다거북', 'Sea Turtle'], ['범프헤드패럿피시', 'Bumphead Parrotfish'], ['잭피시', 'Jackfish'], ['크레이피시', '']] },
                { ko: '레쿠안 2', en: 'Lekuan 2', depth: 18, min: 55, temp: 29, t: '14:20–15:15', life: [['개이빨참치', 'Dogtooth Tuna'], ['나비고기', 'Butterflyfish'], ['나폴레옹피시', 'Napoleon Wrasse'], ['레드투스 트리거', 'Redtooth Triggerfish'], ['블랙스내퍼', 'Black Snapper'], ['스페이드피시', 'Batfish'], ['잭피시', 'Jackfish'], ['화이트팁리프상어', 'Whitetip Reef Shark']] },
            ] },
            { boat: 'Boat 4', guide: 'Hailey', date: '2026.10.05', dives: [
                { ko: '사치코 포인트', en: "Sachiko's Point", depth: 25, min: 55, temp: 26, t: '10:30–11:25', life: [['그레이트바라쿠다', 'Great Barracuda', true], ['그루퍼', 'Grouper'], ['나폴레옹피시', 'Napoleon Wrasse'], ['블랙팁리프상어', 'Blacktip Reef Shark'], ['오랑우탄크랩', 'Orangutan Crab']] },
                { ko: '파헤파', en: 'Pahepa', depth: 20, min: 50, temp: 26, t: '11:50–12:40', life: [['가시복어', ''], ['갯민숭달팽이', 'Nudibranch'], ['게', 'Crab'], ['나폴레옹피시', 'Napoleon Wrasse'], ['바다거북', 'Sea Turtle']] },
                { ko: '부나켄 티무르 1', en: 'Bunaken Timur 1', depth: 18, min: 50, temp: 26, t: '13:50–14:40', life: [['나비고기', 'Butterflyfish'], ['레드투스 트리거', 'Redtooth Triggerfish'], ['바다거북', 'Sea Turtle'], ['엔젤피쉬', ''], ['트럼펫피쉬', ''], ['파이프피시', 'Pipefish']] },
            ] },
        ];
        const chip = ([ko, en, rare]) =>
            `<span class="log-chip${rare ? ' rare' : ''}">${rare ? '<em>RARE</em>' : ''}${ko}${en ? ` <span>${en}</span>` : ''}</span>`;
        const dive = (d, i) =>
            `<div class="log-dive">
                <span class="log-n">Dive ${i + 1}</span>
                <div class="log-main">
                    <div class="log-top">
                        <div class="log-name"><b>${d.ko}</b><i>${d.en}</i></div>
                        <div class="log-meta"><span>${d.depth}m · ${d.min}min · ${d.temp}°C</span><time>${d.t}</time></div>
                    </div>
                    <div class="log-life">${d.life.map(chip).join('')}</div>
                </div>
            </div>`;

        detailBody.innerHTML =
            `<div class="detail-head">
                <span class="detail-flag">Manado · 2026.10.04–05</span>
                <h2>Dive Logbook</h2>
                <p class="detail-meta">보트별 다이빙 기록 · 최대수심 · 다이빙 시간 · 수온</p>
             </div>` +
            boats.map(b => `<section class="log-boat"><h3>${b.boat} <span>${b.guide}</span><time>${b.date}</time></h3>${b.dives.map(dive).join('')}</section>`).join('');

        detailModal.classList.add('open');
        detailModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        detailBody.scrollTop = 0;
        detailOpen = 'manadoLog';
    }

    /* ---------- Local weather (Open-Meteo, no API key) ---------- */
    const wxIcon = (c) => c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 57 ? '🌦️'
        : c <= 67 ? '🌧️' : c <= 77 ? '❄️' : c <= 82 ? '🌦️' : c <= 86 ? '🌨️' : '⛈️';
    const WX_DOW = ['일', '월', '화', '수', '목', '금', '토'];

    async function loadWeather(el, cfg) {
        el.innerHTML = '<p class="wx-note">날씨 불러오는 중…</p>';
        try {
            const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + cfg.lat + '&longitude=' + cfg.lng +
                '&current=temperature_2m,weather_code,wind_speed_10m' +
                '&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_probability_max,wind_speed_10m_max' +
                '&timezone=auto&forecast_days=16';
            const res = await fetch(url);
            if (!res.ok) throw new Error(res.status);
            const w = await res.json();
            const d = w.daily;
            const days = d.time.map((t, i) => ({
                date: t, code: d.weather_code[i], hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i],
                snow: d.snowfall_sum[i], pop: d.precipitation_probability_max[i], wind: d.wind_speed_10m_max[i],
            }));
            const trip = days.filter(x => x.date >= cfg.start && x.date <= cfg.end);
            const show = trip.length ? trip : days.slice(0, 7);

            const [sy, sm, sd] = cfg.start.split('-').map(Number);
            const from = new Date(sy, sm - 1, sd - 15);
            const note = trip.length
                ? '여행 기간 예보'
                : '앞으로 7일 · 여행 날짜 예보는 ' + (from.getMonth() + 1) + '월 ' + from.getDate() + '일부터 표시돼요';

            const card = (x) => {
                const [y, m, dd] = x.date.split('-').map(Number);
                const dow = WX_DOW[new Date(y, m - 1, dd).getDay()];
                const inTrip = x.date >= cfg.start && x.date <= cfg.end;
                return `<div class="wx-day${inTrip ? ' trip' : ''}">
                    <span class="wx-date">${m}.${dd} (${dow})</span>
                    <span class="wx-icon">${wxIcon(x.code)}</span>
                    <span class="wx-temp">${Math.round(x.hi)}° <i>/ ${Math.round(x.lo)}°</i></span>
                    <span class="wx-sub">${cfg.snow ? '❄ ' + x.snow + 'cm' : '☔ ' + x.pop + '%'}</span>
                    <span class="wx-sub">💨 ${Math.round(x.wind)}km/h</span>
                </div>`;
            };
            el.innerHTML =
                `<div class="wx-now"><span>${cfg.place} 지금</span><b>${wxIcon(w.current.weather_code)} ${Math.round(w.current.temperature_2m)}°C</b>` +
                `<span>바람 ${Math.round(w.current.wind_speed_10m)}km/h</span></div>` +
                `<p class="wx-note">${note}</p><div class="wx-days">${show.map(card).join('')}</div>`;
        } catch (e) {
            el.innerHTML = '<p class="wx-note">날씨를 불러오지 못했어요. 잠시 후 다시 열어주세요.</p>';
        }
    }

    function openZao() {
        if (!detailModal) return;
        const MAP = 'https://www.google.com/maps/place/';
        const Z = {
            hanare: MAP + 'HANARE/@38.1246824,140.3942002,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4d0064dea46f:0x480f9513b02e866!8m2!3d38.1246824!4d140.3942002!16s%2Fg%2F11vwltf9qs',
            yuriage: MAP + '%E3%83%95%E3%83%BC%E3%82%BA%E3%82%AC%E3%83%BC%E3%83%87%E3%83%B3%E3%82%86%E3%82%8A%E3%81%82%E3%81%92%E9%A3%9F%E5%BD%A9%E9%A4%A8/@38.177836,140.9436874,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a2170a690fc9d:0x2e0fb907d318fb4c!8m2!3d38.177836!4d140.9436874!16s%2Fg%2F11jp3tn5rj',
            p4: MAP + 'P+4+Zaochuo+Ropeway+Daiichi+Daini+Parking+Lot/@38.1647901,140.3957519,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4b00408b92af:0x352365495bc1d363!8m2!3d38.1647901!4d140.3957519!16s%2Fg%2F11vwkc92_c',
            p7: MAP + 'P+7+Omori+Parking+Lot/@38.1581669,140.3829882,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4b4d0fb04ab9:0x35d1331b5934f14a!8m2!3d38.1581669!4d140.3829882!16s%2Fg%2F11qznsf22p',
            liza: MAP + '%EC%9E%90%EC%98%A4+%EB%9D%BC%EC%9D%B4%EC%9E%90+%EC%9B%94%EB%93%9C/@38.124012,140.4053006,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4ea878c3715f:0x8d49b3779d09daa3!8m2!3d38.124012!4d140.4053006!16s%2Fg%2F122q4v_v',
            roman: MAP + '%EB%8B%A4%EC%9D%B4%EC%87%BC%EB%A1%9C%EB%A7%8C%EC%B9%B8/@38.5759081,140.5151334,17z/data=!3m1!4b1!4m6!3m5!1s0x5f895c2cb2f640e9:0xc6e92bf5a1bedea5!8m2!3d38.5759081!4d140.5151334!16s%2Fg%2F11c0xx9vhl',
            ginzanP: MAP + '%E5%8F%A4%E5%B1%B1%E9%96%A3%E9%A7%90%E8%BB%8A%E5%A0%B4/@38.5709931,140.5298734,17z/data=!3m1!4b1!4m6!3m5!1s0x5f895d151e6bbe47:0xa8050870801a0447!8m2!3d38.5709931!4d140.5298734!16s%2Fg%2F11srl52r49',
            ginzanso: MAP + '%EA%B8%B4%EC%9E%94%EC%86%8C/@38.5722719,140.5284019,17z/data=!3m1!4b1!4m6!3m5!1s0x5f895dd003648b29:0xe2b924b7f17001f0!8m2!3d38.5722719!4d140.5284019!16s%2Fg%2F1tcy8q05',
            kokusai: MAP + '%EC%84%BC%EB%8B%A4%EC%9D%B4+%EA%B3%A0%EC%BF%A0%EC%82%AC%EC%9D%B4+%ED%98%B8%ED%85%94/@38.2569005,140.8777838,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a281657cc5d93:0xad2a2f481b05abc0!8m2!3d38.2569005!4d140.8777838!16s%2Fg%2F12396x41',
            yakiniku: MAP + 'Toramaru+Sendai+Yakiniku+%26+Horumon+%E2%80%93+Kokubuncho+Branch/@38.2635063,140.870158,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a2995a7a08e3b:0x7c7c7fb8823894aa!8m2!3d38.2635063!4d140.870158!16s%2Fg%2F11s00g694j',
            asaichi: MAP + '%EC%84%BC%EB%8B%A4%EC%9D%B4+%EC%95%84%EC%B9%A8%EC%8B%9C%EC%9E%A5/@38.258796,140.8786683,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a2817ec8affbd:0x1f7640ccd496b455!8m2!3d38.258796!4d140.8786683!16s%2Fg%2F120m1b18',
            lunch1: MAP + 'Ryotei+Hamaya+-+Kawamachi+Terrace+Yuriage/@38.1796686,140.9475159,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a21105415b16f:0xdb1c23f900495def!8m2!3d38.1796686!4d140.9475159!16s%2Fg%2F1vzv3gyr',
            rental: MAP + 'ROSSIGNOL+RENTAL+STATION/@38.1646199,140.3959429,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4b00016aaa9d:0xd3d9f3e1a1246ee!8m2!3d38.1646199!4d140.3959429!16s%2Fg%2F11wxr9frm_',
            kiraku: MAP + 'Hotel+Kiraku/@38.163385,140.3952364,17z/data=!3m1!4b1!4m6!3m5!1s0x5f8a4b0c8107e073:0xb53388db5d339a70!8m2!3d38.163385!4d140.3952364!16s%2Fg%2F1tlc__f6',
            daikannon: 'https://maps.app.goo.gl/P2BdooCNWyvkRKQA9',
            airport: 'https://m.blog.naver.com/linezero-_-/224404129633',
            asaRest: 'https://m.blog.naver.com/linezero-_-/224403043870',
            shuttleInfo: 'https://ginzan-artmuseum.com/shuttle/',
            shuttleBook: 'https://www.ginzanonsen.jp/winter/2026/en/index.html',
            c1P4: 'https://maps.app.goo.gl/PqtLiLNn7owHf2Yy6',
            c1Rent: 'https://maps.app.goo.gl/n9MQUT5jDPuyYXZU9',
            c1Lunch: 'https://maps.app.goo.gl/ptjs25q8KAVA4Up58',
            c1Tea: 'https://maps.app.goo.gl/od8iUbGir8xLQvBh8',
            c1P7: 'https://maps.app.goo.gl/V368G4VX6U991PYT6',
            c3Lunch: 'https://maps.app.goo.gl/jo8YG4d4RsHEqoFd8',
            c3Tea: 'https://maps.app.goo.gl/iY3Ff8BoBWGZ48DR7',
        };
        const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
        const OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>';
        const INFO = ['airport', 'asaRest', 'shuttleInfo', 'shuttleBook'];
        const L = (text, key) =>
            `<a class="itin-link ${INFO.includes(key) ? 'info' : 'map'}" href="${Z[key]}" target="_blank" rel="noopener">${INFO.includes(key) ? OUT : PIN}${text}</a>`;
        const zaoDay = (d, date, title, rows, note) =>
            `<div class="itin-day">
                <div class="itin-when"><span class="itin-d">${d}</span><span class="itin-date">${date}</span><span class="itin-title">${title}</span></div>
                <div class="itin-rows">` +
            rows.map(([t, x]) => `<div class="itin-row zao-row"><span class="itin-time">${t}</span><span class="itin-text">${x}</span></div>`).join('') +
            (note ? `<div class="itin-day-note">※ ${note}</div>` : '') +
            `</div></div>`;
        const img = (src, alt, small) =>
            `<a class="zao-img${small ? ' small' : ''}" href="image/zao/${src}" target="_blank" rel="noopener"><img src="image/zao/${src}" alt="${alt}" loading="lazy"></a>`;
        const list = (items) => `<ul class="detail-list zao-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
        const sub = (t) => `<p class="zao-sub">${t}</p>`;
        const route = (t) => `<p class="zao-route">${t}</p>`;

        detailBody.innerHTML =
            `<div class="detail-head">
                <span class="detail-flag">Japan · Zao Onsen</span>
                <h2>Zao Ski Trip</h2>
                <p class="detail-meta">2027.02.19 (금) – 02.24 (수) · 인천 ↔ 센다이</p>
             </div>

             <section class="detail-sec"><h3>Flights</h3>
                <div class="itin-split">
                    ${zaoDay('제주항공', '인천 터미널1', '수하물 15kg', [
                        ['2/19 출국', '<b>08:35</b> 인천 → <b>10:30</b> 센다이'],
                        ['2/24 귀국', '<b>11:30</b> 센다이 → <b>14:40</b> 인천'],
                    ], '7C1631 · 7C1632')}
                    ${zaoDay('아시아나', '인천 터미널2', '수하물 23kg', [
                        ['2/19 출국', '<b>09:35</b> 인천 → <b>11:45</b> 센다이'],
                        ['2/24 귀국', '<b>12:45</b> 센다이 → <b>15:20</b> 인천'],
                    ], 'KE2195 · KE2196')}
                </div>
                ${list(['센다이 공항 ' + L('정보', 'airport')])}
             </section>

             <section class="detail-sec"><h3>Budget</h3>
                <table class="detail-table zao-budget">
                    <tr class="head"><td>항목</td><td>총액</td><td>나머지 (6명)</td><td>오세 (1명)</td></tr>
                    <tr><td>항공권</td><td></td><td>450,000</td><td>450,000</td></tr>
                    <tr><td>차렌트</td><td>1,000,000</td><td>160,000</td><td>40,000</td></tr>
                    <tr><td>숙박 (하나레)</td><td>2,348,287</td><td>335,470</td><td>335,470</td></tr>
                    <tr><td>숙박 (키라쿠)</td><td>2,678,177</td><td>446,360</td><td>-</td></tr>
                    <tr><td>숙박 (고쿠사)</td><td>270,099</td><td>45,020</td><td>-</td></tr>
                    <tr><td>리프트</td><td></td><td>220,000</td><td>-</td></tr>
                    <tr><td>장비 렌탈</td><td></td><td>150,000</td><td>-</td></tr>
                    <tr><td>회비</td><td>3,150,000</td><td>500,000</td><td>150,000</td></tr>
                    <tr class="total"><td>합계</td><td></td><td>2,306,850</td><td>975,470</td></tr>
                </table>
             </section>

             <section class="detail-sec"><h3>Schedule</h3>
                <div class="itin-days">
                    ${zaoDay('Day 1', '2/19 (금)', '도착 · 하나레', [
                        ['11:30', '차 수령 (선발대)'],
                        ['13:00', L('점심', 'lunch1')],
                        ['14:00', L('장보기', 'yuriage')],
                        ['17:30', L('체크인 · 하나레', 'hanare')],
                        ['', '셀프 저녁'],
                    ])}
                    ${zaoDay('Day 2', '2/20 (토)', '자오온천 스키장', [
                        ['09:00', L('자오 P4', 'p4')],
                        ['09:00', L('렌탈', 'rental')],
                        ['16:00', L('자오 P7', 'p7')],
                        ['17:00', '외식 저녁'],
                    ])}
                    ${zaoDay('Day 3', '2/21 (일)', '라이자월드 · 긴잔온천', [
                        ['06:00', '오세 출발'],
                        ['10:00', '체크아웃'],
                        ['', L('라이자월드', 'liza')],
                        ['14:00', '이동'],
                        ['15:00', L('체크인 · 키라쿠', 'kiraku')],
                        ['16:40', L('긴잔 주차', 'ginzanP')],
                        ['17:00', '셔틀'],
                        ['17:30', L('소바', 'roman')],
                        ['19:30', L('셔틀 막차', 'ginzanso')],
                    ])}
                    ${zaoDay('Day 4', '2/22 (월)', '자오온천 스키장', [
                        ['', '자오 스키장 도보'],
                        ['', '셀프 저녁'],
                    ])}
                    ${zaoDay('Day 5', '2/23 (화)', '센다이', [
                        ['09:00', '산책'],
                        ['11:00', '체크아웃'],
                        ['', '가는 길 무계획 점심'],
                        ['14:00', L('대관음', 'daikannon')],
                        ['15:00', L('체크인 · 고쿠사', 'kokusai')],
                        ['15:30', '자유시간'],
                        ['18:00', L('야키니쿠', 'yakiniku')],
                    ])}
                    ${zaoDay('Day 6', '2/24 (수)', '귀국', [
                        ['08:00', L('아침시장', 'asaichi')],
                        ['09:00', '체크아웃'],
                        ['09:30', '제주팀 드랍'],
                        ['10:00', '차 반납'],
                    ])}
                </div>
             </section>

             <section class="detail-sec"><h3>자오온센리조트 스키장</h3>
                ${sub('1. 전체맵')}
                ${list(['1일차 코스 : 빨강 → 보라 → 파랑'])}
                ${img('course-day1.jpg', '1일차 코스')}
                ${route(L('P4 주차', 'c1P4') + ' → ' + L('렌탈', 'c1Rent') + ' → 3번 → 12번 → 17번 → 2번 → 정상 → 오세랑 ' + L('점심', 'c1Lunch') + ' → 유토피아 → 쿠로히메 → ' + L('티타임', 'c1Tea') + ' → 39번 → 2번 → 유토피아 → 오모리 → ' + L('P7 접선', 'c1P7'))}
                ${list(['3일차 코스 : 빨강 → 보라 → 파랑 → 연두'])}
                ${img('course-day3.jpg', '3일차 코스')}
                ${route('도보 3번 → 12번 → 츄오 → 35번 → 33번 → 12번 → 17번 → ' + L('점심', 'c3Lunch') + ' → 2번 → 정상 → 유토피아 → 20번 → 오히라 → 4번 → 33번 → ' + L('티타임', 'c3Tea') + ' → 12번 → 17번 → 유토피아 → 햐쿠만인 → 쿠로히메 → 아스트라 → 1번 마무리')}
                ${sub('2. 코스맵')}
                ${img('course-map.jpg', '코스맵')}
                ${sub('3. 로프웨이 스테이션 : 오세 참고')}
                ${img('ropeway.jpg', '로프웨이 스테이션')}
                ${sub('4. 스키장 정보')}
                <div class="zao-pages">${img('zao-info-1.jpg', '스키장 정보 1', true)}${img('zao-info-2.jpg', '스키장 정보 2', true)}</div>
                ${list(['리프트권 : 9,000엔', '주차비 : 하루 1,000엔', '수빙라이트업 (야간로프웨이) : 4,600엔'])}
             </section>

             <section class="detail-sec"><h3>자오 라이자월드 스키장</h3>
                ${sub('1. 전체맵')}
                ${img('liza-course.jpg', '라이자월드 전체맵', true)}
                ${sub('2. 스키장 정보')}
                <div class="zao-pages">${img('liza-info-1.jpg', '스키장 정보 1', true)}${img('liza-info-2.jpg', '스키장 정보 2', true)}</div>
                ${list(['리프트권 : 5,000엔', '주차비 : 하루 1,000엔'])}
             </section>

             <section class="detail-sec"><h3>참고</h3>
                ${list([
                    '공항 내 ATM : 게이트 기준 오른쪽 끝 / 1층',
                    '트래블월렛은 AEON 출금 가능',
                    '렌트는 국내선 도착 카운터에서 전화',
                    '아침시장 밥집 ' + L('정보', 'asaRest'),
                    '자오 가이드맵',
                ])}
                ${img('guide-map-1.jpg', '자오 가이드맵')}
                ${list(['자오 상점맵'])}
                ${img('shop-map-1.jpg', '자오 상점맵')}
             </section>

             <section class="detail-sec"><h3>저녁 장보기</h3>
                ${list([
                    '1일차 저녁 : 고기, 라면',
                    '4일차 저녁 : 부대찌개, 햄구이',
                    '아침 먹을 것들 : 빵, 우유, 커피, 버터, 잼',
                    '간식 : 과일, 에너지젤, 과자, 사탕, 초콜렛',
                    '음주류 : 물, 음료, 소주, 맥주',
                ])}
             </section>

             <section class="detail-sec"><h3>긴잔온천 셔틀</h3>
                ${list([L('정보', 'shuttleInfo') + ' : 20분 간격 / 10분 탑승', L('예약', 'shuttleBook') + ' : 인당 1,200엔 / 사전예약 필수'])}
             </section>

             <section class="detail-sec"><h3>한국에서 챙겨갈 것</h3>
                ${list(['라면, 햇반, 김치, 기본양념, 고추장'])}
             </section>

             <section class="detail-sec"><h3>개설식 회의</h3>
                ${list(['선발대 차량 인수 건', '첫날 야간 수빙라이트업 볼지말지', '오세 일정', '1차 회비'])}
             </section>

             <section class="detail-sec"><h3>Weather</h3><div class="wx" id="zaoWeather"></div></section>`;

        loadWeather(detailBody.querySelector('#zaoWeather'),
            { lat: 38.16, lng: 140.44, start: '2027-02-19', end: '2027-02-24', place: '자오온천', snow: true });
        detailModal.classList.add('open');
        detailModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        detailBody.scrollTop = 0;
        detailOpen = 'zao';
    }

    function openDetail(key) {
        if (key === 'zao') return openZao();
        if (key === 'manadoLog') return openLogbook();
        if (key !== 'manado' || !detailModal) return;
        const food = [
            ['First Class', '메가마스 해변 · 오션뷰 · 대형 생선구이 · 칠리크랩'],
            ['Om Iker', '참치 턱살 구이 원조집 · 한국어 주문 가능'],
            ['Warung Boke', '돼지고기 전문 · 쏘토 바비 · 바비 불루(대나무 통구이)'],
            ['Hapa Kitchen', '웨스턴-아시안 퓨전 · 버거 · 파스타 · 스테이크'],
            ['Raja Oci Paniki', '해산물 숯불구이 · 오징어구이 · 공항 근처'],
            ['Se7en Bar & Lounge', '타운스퀘어 옥상 라이브 뮤직 바'],
            ['Marugame Udon', '일식 우동 · 새우튀김'],
            ['Sushi Bar Manado', '현지 해산물 스시'],
            ['Wisata Bahari', '가장 오래된 유명 씨푸드 레스토랑'],
            ['Solaria', '국민 패밀리 레스토랑 · 향신료 약함'],
        ];
        const day = (d, date, title, rows, note) =>
            `<div class="itin-day">
                <div class="itin-when"><span class="itin-d">${d}</span><span class="itin-date">${date}</span><span class="itin-title">${title}</span></div>
                <div class="itin-rows">` +
            rows.map(([t, x]) => `<div class="itin-row"><span class="itin-time">${t}</span><span class="itin-text">${x}</span></div>`).join('') +
            (note ? `<div class="itin-day-note">※ ${note}</div>` : '') +
            `</div></div>`;

        detailBody.innerHTML =
            `<div class="detail-head">
                <span class="detail-flag">Indonesia · Manado</span>
                <h2>Bunaken Diving Tour</h2>
                <p class="detail-meta">2026.10.3–10.7 · 3박 5일 · 이스타항공 · 애스턴 호텔 · 인투블 마나도 · 3인</p>
             </div>` +

            `<div class="detail-tabs">
                <button class="detail-tab active" data-tab="itin">Itinerary</button>
                <button class="detail-tab" data-tab="dive">Diving</button>
                <button class="detail-tab" data-tab="cost">Cost</button>
                <button class="detail-tab" data-tab="food">Places</button>
                <button class="detail-tab" data-tab="prep">Prep</button>
             </div>
             <div class="detail-panels">` +

            `<div class="detail-tabpanel active" data-panel="itin"><div class="itin">` +
            day('Day 1', '10/3 (토)', '출발', [
                ['저녁', '인천국제공항 집결 (출발 3시간 전 권장) · 이스타항공 <b>ZE535</b> 체크인 · 다이빙 장비 수하물 위탁'],
                ['심야', 'ZE535 인천 → 마나도 출발 · 기내 취침 권장'],
                ['안내', '애스턴 호텔 객실은 이날 밤부터 확보되어 새벽 도착 즉시 입실 가능'],
            ]) +
            day('Day 2', '10/4 (일)', '도착 &amp; 첫 다이빙', [
                ['01:15', '마나도 삼 라툴랑이 국제공항 도착 (<b>ZE535</b>)'],
                ['~01:40', '도착비자(e-VOA) 확인 · 입국심사 · 수하물 · All Indonesia 전자신고'],
                ['02:00', '인투블 공항 픽업 → 애스턴 호텔 입실 · 휴식'],
                ['07:20', '호텔 픽업 (첫날) → 다이브샵'],
                ['08:30', '보트 출항 — 부나켄 해양국립공원'],
                ['09:30', '1차 다이빙 (수직 절벽 월 다이빙)'],
                ['11:30', '2차 다이빙'],
                ['12:30', '보트 위 <b>수제 한식 도시락</b> 점심 · 커피'],
                ['14:30', '3차 다이빙'],
                ['16:00', '호텔 복귀 · 휴식'],
                ['저녁', '자유 — 시내 맛집 (예: Om Iker 참치 턱살구이)'],
            ], '새벽 도착 직후 일정이라 첫날 다이빙 시각은 컨디션·현지 상황에 따라 조정될 수 있어요') +
            day('Day 3', '10/5 (월)', '부나켄 다이빙', [
                ['07:40', '호텔 픽업 (둘째 날부터 약 20분 늦게) → 다이브샵'],
                ['08:30', '보트 출항'],
                ['09:30', '1차 다이빙'],
                ['11:30', '2차 다이빙'],
                ['12:30', '보트 점심'],
                ['14:30', '3차 다이빙'],
                ['16:00', '호텔 복귀'],
                ['저녁', '자유 — 맛집 탐방 (해산물 숯불구이 Raja Oci 등)'],
            ], '이날이 <b>마지막 다이빙</b> → 10/7 새벽 출국까지 약 36시간, 다이빙 후 비행 18시간 규정 충족') +
            day('Day 4', '10/6 (화)', '토모트립 &amp; 귀국 준비', [
                ['오전', '애스턴 조식 · 짐 정리'],
                ['11:00', '애스턴 <b>체크아웃</b> (짐 보관 요청 가능)'],
                ['낮', '<b>토모트립</b> 출발 — 토모혼 고산지대로 이동 (리노우 호수 · 토모혼 꽃시장)'],
                ['오후', '부킷카시(사랑의 언덕) 유황온천 트래킹 · 톤다노 호수 · <b>프라이빗 독채 온천 + 전신 마사지</b>'],
                ['저녁', '토모혼 나이트마켓 체험 · 저녁 식사'],
                ['23:00', '공항으로 이동 (심야 비행 대비)'],
            ], '토모트립 코스·순서는 아래 「토모트립」 섹션 참고 — 현지 진행에 따라 달라질 수 있어요') +
            day('Day 5', '10/7 (수)', '귀국', [
                ['자정~새벽', '공항 체크인 · 출국 심사 · 면세'],
                ['02:20', '마나도 → 인천 출발 (<b>ZE536</b>)'],
                ['오전', '인천국제공항 도착 · 해산'],
            ]) +
            `</div></div>` +

            `<div class="detail-tabpanel" data-panel="dive"><section class="detail-sec"><h3>Bunaken Diving</h3>
                <p class="detail-note">바다 나가는 날 — 07:20~07:40 호텔 픽업 · 08:30 출항 · 09:30 / 11:30 / 14:30 3회 다이빙 · 12:30 보트 위 수제 한식 점심 · 16:00 호텔 복귀. 둘째 날부터 픽업이 약 20분 늦어져요.</p>
                <ul class="detail-list">
                    <li>수직 절벽 <b>월 다이빙</b> · 이글레이 · 참치 떼 · 범프헤드</li>
                    <li>수온 연중 28~30°C · <b>3mm 슈트 또는 래시가드</b> 권장</li>
                    <li>포함 — 가이드 · 보트 · 탱크/웨이트 · 점심 · 타올 · 국립공원 입장료</li>
                    <li>불포함 — 개인 장비(자가 지참) · 컴퓨터 렌탈 $10</li>
                </ul>
             </section>` +

            `<section class="detail-sec"><h3>Tomohon Land Tour</h3>
                <p class="detail-note">Day 4 · 11:00 체크아웃 후 시작 → 저녁 식사 → 23:00 공항 샌딩까지, 토모혼 고산지대 중심의 하루 코스예요. (2인 이상 $90/인 · 시설이용료·입장료·주차 포함 / 식음료 별도)</p>
                <ul class="detail-list">
                    <li><b>리노우 호수 (Linow Lake)</b> — 유황 성분으로 시시각각 색이 변하는 화산 호수</li>
                    <li><b>토모혼 꽃시장 · 팔랑기 꽃정원</b> — '꽃의 도시' 토모혼의 화훼 시장/정원</li>
                    <li><b>부킷카시 (사랑의 언덕)</b> — 유황 노천온천 연기가 피어오르는 활화산지대 트래킹</li>
                    <li><b>부끼도아 정글 트래킹</b> — 열대 정글 트레킹 (선택)</li>
                    <li><b>톤다노 호수</b> — 미나하사 최대 담수호</li>
                    <li><b>프라이빗 독채 온천 + 전신 마사지</b> — 다이빙 피로 회복</li>
                    <li><b>토모혼 나이트마켓</b> — 현지 '극한시장'으로 유명한 야시장 체험</li>
                </ul>
                <p class="detail-note">코스 순서·소요 시간은 현지 진행 상황과 교통·날씨에 따라 달라질 수 있어요.</p>
             </section></div>` +

            `<div class="detail-tabpanel" data-panel="cost"><section class="detail-sec"><h3>Cost</h3>
                <table class="detail-table">
                    <tr><td>부나켄 다이빙 (10/4–10/5)</td><td>$150 × 3 × 2</td><td>$900</td></tr>
                    <tr><td>국립공원 입장료</td><td>$10 × 3</td><td>$30</td></tr>
                    <tr><td>애스턴 호텔 (트윈)</td><td>$40 × 3박</td><td>$120</td></tr>
                    <tr><td>애스턴 호텔 (더블)</td><td>$40 × 3박</td><td>$120</td></tr>
                    <tr><td>공항 픽업 (편도)</td><td>3인</td><td>$40</td></tr>
                    <tr><td>토모트립 (육상 투어)</td><td>$90 × 3</td><td>$270</td></tr>
                    <tr class="total"><td>Total</td><td></td><td>$1,480</td></tr>
                </table>
                <div class="detail-callout">예약금 <b>$480</b> · 잔금 <b>$1,000</b> (현지 결제, 10/4) · 항공 · 팁 · 개인경비 별도</div>
             </section></div>` +

            `<div class="detail-tabpanel" data-panel="food">` +
            `<section class="detail-sec"><h3>Key Places</h3>
                <div class="food-grid">
                    <div class="food-item"><div class="food-info"><b>애스턴 호텔</b><span>3박 숙소 · 마나도</span></div><a class="food-map" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Aston Manado Hotel')}" target="_blank" rel="noopener" aria-label="애스턴 호텔 지도">Google Maps</a></div>
                    <div class="food-item"><div class="food-info"><b>마나도 국제공항</b><span>삼 라툴랑이 (MDC)</span></div><a class="food-map" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Sam Ratulangi International Airport Manado')}" target="_blank" rel="noopener" aria-label="마나도 공항 지도">Google Maps</a></div>
                    <div class="food-item"><div class="food-info"><b>인투블 마나도</b><span>다이빙 샵 · Marina Plaza (Boulevard)</span></div><a class="food-map" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Marina Plaza, Jl. Piere Tendean, Manado 95111')}" target="_blank" rel="noopener" aria-label="인투블 샵 지도">Google Maps</a></div>
                </div>
             </section>` +
            `<section class="detail-sec"><h3>Best 10 Eats <span class="detail-src">by In2Blue</span></h3>
                <div class="food-grid">` +
            food.map(([n, d]) => {
                const q = encodeURIComponent(n + ' Manado');
                return `<div class="food-item"><div class="food-info"><b>${n}</b><span>${d}</span></div>` +
                    `<a class="food-map" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener" aria-label="${n} 지도">Google Maps</a></div>`;
            }).join('') +
            `</div></section></div>` +

            `<div class="detail-tabpanel" data-panel="prep">` +
            `<div class="check-card">
                <div class="check-head"><span class="check-title">Packing Checklist</span><span class="check-progress">${checkDone()} / ${checkItems.length}</span></div>
                <ul class="check-list">${checklistItemsHtml()}</ul>
                <button class="check-reset">체크 초기화</button>
             </div>` +
            `<section class="detail-sec"><h3>Entry Guide</h3>
                <ul class="detail-list">
                    <li><b>비자</b> — 도착비자(VOA) 필수 · 50만 루피아(약 $35). 출발 전 <b>e-VOA 온라인 발급</b> 권장</li>
                    <li><b>전자신고</b> — 세관+검역 통합 「All Indonesia」 전자신고, 입국 72시간 전부터 <b>allindonesia.imigrasi.go.id</b> 에서 무료 작성 (e-VOA도 같은 곳에서 신청 가능)</li>
                    <li><b>여권</b> — 유효기간 6개월 이상 + 왕복 항공권</li>
                    <li><b>다이빙 후 비행</b> — 마지막 다이빙 후 최소 18시간 뒤 탑승 (10/5 다이빙 → 10/7 새벽 출국, 규정 충족)</li>
                </ul>
                <p class="detail-note">일정·비용은 인투블 견적서(20260821-001) 기준이며, 현지 기상·해상 상황에 따라 변경될 수 있어요.</p>
             </section>` +
            `<section class="detail-sec"><h3>Quick Links</h3>
                <div class="detail-links">
                    <a href="https://www.manadodive.co.kr" target="_blank" rel="noopener">인투블 마나도</a>
                    <a href="https://allindonesia.imigrasi.go.id" target="_blank" rel="noopener">e-VOA · 전자신고</a>
                    <a href="https://www.eastarjet.com" target="_blank" rel="noopener">이스타항공</a>
                    <a href="https://search.naver.com/search.naver?query=달러환율" target="_blank" rel="noopener">환율</a>
                    <a href="https://www.google.com/search?q=manado+weather" target="_blank" rel="noopener">마나도 날씨</a>
                    <a href="https://open.kakao.com/o/git3MgNi" target="_blank" rel="noopener">크루 오픈채팅</a>
                </div>
             </section></div></div>`;

        detailModal.classList.add('open');
        detailModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        detailBody.scrollTop = 0;
        detailOpen = 'manado';
    }

    function closeDetail() {
        if (!detailModal) return;
        detailModal.classList.remove('open');
        detailModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        detailOpen = null;
    }

    /* ---------- In-page image viewer (tap to open/close, pinch / wheel to zoom, drag to pan) ---------- */
    const zoomView = document.createElement('div');
    zoomView.className = 'zoom-view';
    zoomView.setAttribute('aria-hidden', 'true');
    zoomView.innerHTML = '<img alt="">';
    document.body.appendChild(zoomView);
    const zoomImg = zoomView.querySelector('img');
    let zs = 1, ztx = 0, zty = 0;
    const zPointers = new Map();
    let zGesture = null;   // snapshot at gesture start
    let zMoved = false;
    let zTap = false;      // set on a clean single-finger release; the click that follows closes

    const zApply = () => { zoomImg.style.transform = `translate(${ztx}px, ${zty}px) scale(${zs})`; };
    const zCenter = () => ({ x: innerWidth / 2, y: innerHeight / 2 });
    function zSnapshot() {
        const pts = [...zPointers.values()];
        const mid = pts.length > 1
            ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : { x: pts[0].x, y: pts[0].y };
        const dist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
        zGesture = { s: zs, tx: ztx, ty: zty, mid, dist, n: pts.length };
    }
    function openZoom(src, alt) {
        zs = 1; ztx = 0; zty = 0; zApply();
        zoomImg.src = src; zoomImg.alt = alt || '';
        zoomView.classList.add('open');
        zoomView.setAttribute('aria-hidden', 'false');
    }
    function closeZoom() {
        zoomView.classList.remove('open');
        zoomView.setAttribute('aria-hidden', 'true');
    }
    zoomView.addEventListener('pointerdown', (e) => {
        try { zoomView.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or lost pointer */ }
        zPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (zPointers.size === 1) zMoved = false;
        else zMoved = true;   // a second finger is never a tap
        zSnapshot();
    });
    zoomView.addEventListener('pointermove', (e) => {
        if (!zPointers.has(e.pointerId)) return;
        zPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = [...zPointers.values()];
        const g = zGesture, c = zCenter();
        if (pts.length > 1 && g.n > 1) {
            const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
            const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            zs = Math.min(6, Math.max(1, g.s * dist / g.dist));
            // keep the image point under the start midpoint under the fingers
            const ux = (g.mid.x - c.x - g.tx) / g.s, uy = (g.mid.y - c.y - g.ty) / g.s;
            ztx = mid.x - c.x - zs * ux;
            zty = mid.y - c.y - zs * uy;
        } else if (pts.length === 1) {
            const dx = pts[0].x - g.mid.x, dy = pts[0].y - g.mid.y;
            if (Math.hypot(dx, dy) > 6) zMoved = true;
            if (zs > 1) { ztx = g.tx + dx; zty = g.ty + dy; }
        }
        zApply();
    });
    const zEnd = (e) => {
        if (!zPointers.has(e.pointerId)) return;
        zPointers.delete(e.pointerId);
        if (zPointers.size) { zSnapshot(); return; }
        if (zs < 1.05) { zs = 1; ztx = 0; zty = 0; zApply(); }
        // Close on the click that follows a plain tap (not on pointerup): on phones the click
        // fires after the release, and if the viewer were already hidden it would land on the
        // image underneath and reopen it.
        zTap = !zMoved && e.type === 'pointerup';
    };
    zoomView.addEventListener('pointerup', zEnd);
    zoomView.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (zTap) closeZoom();
        zTap = false;
    });
    zoomView.addEventListener('pointercancel', zEnd);
    zoomView.addEventListener('wheel', (e) => {
        e.preventDefault();
        const c = zCenter(), s0 = zs;
        zs = Math.min(6, Math.max(1, zs * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
        const ux = (e.clientX - c.x - ztx) / s0, uy = (e.clientY - c.y - zty) / s0;
        ztx = e.clientX - c.x - zs * ux;
        zty = e.clientY - c.y - zs * uy;
        if (zs === 1) { ztx = 0; zty = 0; }
        zApply();
    }, { passive: false });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && zoomView.classList.contains('open')) { e.stopImmediatePropagation(); closeZoom(); }
    }, true);

    if (detailModal) {
        detailBody.addEventListener('click', (e) => {
            const a = e.target.closest('.zao-img');
            if (!a) return;
            e.preventDefault();
            openZoom(a.getAttribute('href'), a.querySelector('img')?.alt);
        });
    }

    if (detailModal) {
        detailModal.querySelector('.detail-close').addEventListener('click', closeDetail);
        detailModal.querySelector('.detail-backdrop').addEventListener('click', closeDetail);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && detailOpen) closeDetail(); });

        detailBody.addEventListener('click', (e) => {
            const tab = e.target.closest('.detail-tab');
            if (tab) {
                detailBody.querySelectorAll('.detail-tab').forEach(t => t.classList.toggle('active', t === tab));
                detailBody.querySelectorAll('.detail-tabpanel').forEach(p => p.classList.toggle('active', p.dataset.panel === tab.dataset.tab));
                detailBody.scrollTop = 0;
                return;
            }
            const item = e.target.closest('.check-item');
            if (item) {
                const id = item.dataset.id;
                checked[id] = !checked[id];
                item.classList.toggle('done', checked[id]);
                item.querySelector('.check-box').textContent = checked[id] ? '✓' : '';
                saveChecks();
                updateCheckProgress();
                return;
            }
            if (e.target.closest('.check-reset')) {
                checked = {};
                saveChecks();
                const list = detailBody.querySelector('.check-list');
                if (list) list.innerHTML = checklistItemsHtml();
                updateCheckProgress();
            }
        });
    }

    /* ---------- C2E Tours videos (thumbnail -> opens on YouTube) ---------- */
    const videos = [
        { id: 'MwaYwdTxXw4', title: 'C2E in Niseko' },
        { id: 'YlUIl1EUcJ0', title: 'C2E Bohol Tour' },
        { id: 'GKeFacM-Rb8', title: 'C2E Anilao Tour' },
        { id: 'MzHY_3FrsMI', title: 'C2E Liloan Tour' },
        { id: '74ywr5ugxvk', title: 'C2E Bohol Tour' },
        { id: 'Ww8BeS-rVnU', title: 'C2E Palau Tour' },
        { id: 'Sha6-Esf5Hs', title: 'C2E Sabang Tour' },
    ];
    const videoGrid = document.getElementById('videoGrid');
    if (videoGrid) {
        videos.forEach(v => {
            const item = document.createElement('div');
            item.className = 'video-item';
            item.innerHTML =
                `<a class="video-card" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener" aria-label="Watch on YouTube: ${v.title}">` +
                `<img src="https://img.youtube.com/vi/${v.id}/hqdefault.jpg" alt="${v.title}" loading="lazy">` +
                `<span class="play-btn"></span>` +
                `<span class="video-tag">Watch on YouTube ↗</span>` +
                `</a>` +
                `<h3 class="video-title">${v.title}</h3>`;
            videoGrid.appendChild(item);
        });
    }

    /* ---------- Gallery (load-more batches) ---------- */
    const galleryGrid = document.getElementById('galleryGrid');
    const galleryMoreBtn = document.getElementById('galleryMore');
    const galleryMoreCount = document.getElementById('galleryMoreCount');
    const galleryFilter = document.getElementById('galleryFilter');
    const GALLERY_PAGE = 12;
    let gList = galleryImages;   // photos in the active album filter
    let gShown = 0;

    function renderGalleryBatch() {
        const next = gList.slice(gShown, gShown + GALLERY_PAGE);
        const frag = document.createDocumentFragment();
        next.forEach((img, k) => {
            const idx = gShown + k;
            const fig = document.createElement('figure');
            fig.className = 'gallery-item';
            fig.dataset.index = idx;
            const label = (galleryAlbums.find(a => a.id === img.album) || {}).label || '';
            fig.innerHTML = `<img src="${img.src}" alt="C2E moment ${idx + 1}" loading="lazy"><figcaption><b>${label}</b>${img.taken ? `<span>${img.taken}</span>` : ''}</figcaption>`;
            frag.appendChild(fig);
        });
        galleryGrid.appendChild(frag);
        gShown += next.length;
        const remaining = gList.length - gShown;
        if (galleryMoreBtn) {
            galleryMoreBtn.hidden = remaining <= 0;
            if (galleryMoreCount) galleryMoreCount.textContent = remaining > 0 ? '(' + remaining + ')' : '';
        }
    }

    function setGalleryAlbum(id) {
        gList = id === 'all' ? galleryImages : galleryImages.filter(img => img.album === id);
        gShown = 0;
        galleryGrid.innerHTML = '';
        renderGalleryBatch();
        galleryFilter.querySelectorAll('.gallery-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.album === id);
        });
    }

    // Album chips (only when there is more than one album)
    if (galleryFilter && galleryAlbums.length > 1) {
        const chip = (id, label, count) =>
            `<button type="button" class="gallery-chip" data-album="${id}">${label} <span>${count}</span></button>`;
        galleryFilter.innerHTML = chip('all', 'All', galleryImages.length) +
            galleryAlbums.map(a => chip(a.id, a.label, a.count)).join('');
        galleryFilter.hidden = false;
        galleryFilter.addEventListener('click', (e) => {
            const c = e.target.closest('.gallery-chip');
            if (c) setGalleryAlbum(c.dataset.album);
        });
    }
    // Open on the most recent album (albums are sorted newest first)
    setGalleryAlbum(galleryAlbums.length > 1 ? galleryAlbums[0].id : 'all');
    if (galleryMoreBtn) galleryMoreBtn.addEventListener('click', renderGalleryBatch);

    /* ---------- Lightbox (navigates the full gallery, not just loaded ones) ---------- */
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCount = document.getElementById('lightboxCount');
    const closeBtn = lightbox.querySelector('.lightbox-close');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    let lbIndex = 0;

    function showLightbox(i) {
        const n = gList.length;
        if (n === 0) return;
        lbIndex = (i + n) % n;
        lightboxImg.src = gList[lbIndex].src;
        if (lightboxCount) lightboxCount.textContent = (lbIndex + 1) + ' / ' + n;
    }
    function openLightbox(i) {
        showLightbox(i);
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
    }
    const closeLightbox = () => {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
        lightboxImg.src = '';
    };

    // Delegated click (covers items added later via "load more")
    galleryGrid.addEventListener('click', (e) => {
        const item = e.target.closest('.gallery-item');
        if (item) openLightbox(+item.dataset.index);
    });

    closeBtn.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); showLightbox(lbIndex - 1); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); showLightbox(lbIndex + 1); });
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    // Click the enlarged image again → close
    lightboxImg.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('open')) return;
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
        else if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
    });

    // Swipe navigation on touch devices
    let lbTouchX = null;
    lightbox.addEventListener('touchstart', (e) => { lbTouchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
        if (lbTouchX === null) return;
        const dx = e.changedTouches[0].clientX - lbTouchX;
        if (Math.abs(dx) > 45) showLightbox(lbIndex + (dx < 0 ? 1 : -1));
        lbTouchX = null;
    }, { passive: true });

    /* ---------- D-day to next tour ---------- */
    // date: [year, month, day] once the departure day is fixed; until then the month is shown instead of a countdown
    const NEXT_TOUR = { ko: '자오온천', en: 'Zao Onsen', icon: '🏂', month: '2027.02', date: [2027, 2, 19] };
    const nextTourDate = NEXT_TOUR.date ? new Date(NEXT_TOUR.date[0], NEXT_TOUR.date[1] - 1, NEXT_TOUR.date[2]) : null;
    function daysUntil(d) {
        const now = new Date(); now.setHours(0, 0, 0, 0);
        return Math.ceil((d - now) / 86400000);
    }
    function ddayLabel() {
        const n = daysUntil(nextTourDate);
        return n > 0 ? 'D-' + n : (n === 0 ? 'D-DAY' : 'D+' + (-n));
    }
    function renderDday() {
        const hero = document.getElementById('heroDday');
        const upcomingSec = document.getElementById('upcoming');
        const active = !nextTourDate || daysUntil(nextTourDate) >= 0;
        if (upcomingSec) upcomingSec.hidden = !active;
        if (hero) hero.hidden = !active;
        if (!active) return;
        const dd = nextTourDate ? ddayLabel() : NEXT_TOUR.month;
        const nm = currentLang === 'ko' ? NEXT_TOUR.ko : NEXT_TOUR.en;
        const lbl = currentLang === 'ko' ? '다음 투어' : 'NEXT TOUR';
        if (hero) hero.innerHTML = `<span class="dd-label">${lbl}</span> ${NEXT_TOUR.icon} ${nm} <b>${dd}</b>`;
        const badge = document.getElementById('upcomingBadge');
        if (badge) {
            badge.innerHTML = nextTourDate
                ? `${NEXT_TOUR.date.map((v, i) => (i ? String(v).padStart(2, '0') : v)).join('.')} · <span id="upcomingDday">${dd}</span>`
                : NEXT_TOUR.month;
        }
    }
    renderDday();

    /* ---------- Scroll to top ---------- */
    const toTop = document.getElementById('toTop');
    if (toTop) {
        const onScrollTop = () => toTop.classList.toggle('show', window.scrollY > 500);
        onScrollTop();
        window.addEventListener('scroll', onScrollTop, { passive: true });
        toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    /* ---------- Shared mini toast (also used by store) ---------- */
    const toastElG = document.getElementById('toast');
    let toastTimerG;
    function showToast(msg) {
        if (!toastElG) return;
        toastElG.textContent = msg;
        toastElG.hidden = false;
        requestAnimationFrame(() => toastElG.classList.add('show'));
        clearTimeout(toastTimerG);
        toastTimerG = setTimeout(() => {
            toastElG.classList.remove('show');
            setTimeout(() => { toastElG.hidden = true; }, 300);
        }, 2200);
    }

    /* ---------- Scroll progress bar ---------- */
    const progress = document.getElementById('scrollProgress');
    if (progress) {
        const updateProgress = () => {
            const doc = document.documentElement;
            const max = doc.scrollHeight - window.innerHeight;
            const y = window.scrollY || window.pageYOffset || doc.scrollTop || 0;
            progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
        };
        updateProgress();
        window.addEventListener('scroll', updateProgress, { passive: true });
        window.addEventListener('resize', updateProgress, { passive: true });
    }

    /* ---------- Scrollspy: highlight active nav link ---------- */
    const navMap = {};
    document.querySelectorAll('.nav-links a[href^="#"]').forEach(a => {
        navMap[a.getAttribute('href').slice(1)] = a;
    });
    const spySections = document.querySelectorAll('.main-content section[id]');
    if (spySections.length && 'IntersectionObserver' in window) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                const link = navMap[e.target.id];
                if (!link) return;
                Object.values(navMap).forEach(a => a.classList.remove('active'));
                link.classList.add('active');
            });
        }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
        spySections.forEach(s => spy.observe(s));
    }

    /* ---------- Share (Web Share API → clipboard fallback) ---------- */
    const shareBtn = document.getElementById('shareBtn');
    if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
            const shareData = {
                title: 'C2E — Closer to Earth',
                text: currentLang === 'ko' ? 'C2E · 바다와 눈을 누비는 크루' : 'C2E · a crew that dives the sea and rides the snow',
                url: location.href.split('#')[0],
            };
            // Desktop gets the ugly OS share window from navigator.share, so only use the
            // native sheet on touch/mobile (where KakaoTalk etc. show up). Desktop copies the link.
            const isTouch = window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(max-width: 768px)').matches;
            try {
                if (navigator.share && isTouch) { await navigator.share(shareData); return; }
                await navigator.clipboard.writeText(shareData.url);
                showToast(currentLang === 'ko' ? '링크를 복사했어요' : 'Link copied');
            } catch (e) { /* user cancelled or blocked — no-op */ }
        });
    }

    /* ---------- PWA service worker ---------- */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        });
    }

    /* ---------- PWA install (Add to Home Screen) ---------- */
    const installBtn = document.getElementById('installBtn');
    if (installBtn) {
        let deferredPrompt = null;
        const ua = navigator.userAgent || '';
        const isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
        const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|NAVER|Line\/|DaumApps|; wv\)/i.test(ua);
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

        // Android / desktop Chrome: capture the native prompt and reveal the button
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            if (!isStandalone) installBtn.hidden = false;
        });
        // iOS & in-app browsers get no prompt event — still show the button (with guided steps)
        if ((isIOS || inApp) && !isStandalone) installBtn.hidden = false;

        const installModal = document.getElementById('installModal');
        const installSteps = document.getElementById('installSteps');

        function stepsHtml() {
            const ko = currentLang === 'ko';
            if (inApp) {
                return ko
                    ? '<li>지금은 카톡·인스타 같은 <b>앱 안의 브라우저</b>예요. 여기선 홈 화면 추가가 안 됩니다.</li>'
                    + '<li>화면 <b>오른쪽 위</b> 또는 <b>아래</b>의 <span class="ih-key">···</span> 메뉴를 누르세요.</li>'
                    + '<li><b>‘Safari로 열기’</b>(아이폰) 또는 <b>‘다른 브라우저로 열기’</b>(안드로이드)를 선택하세요.</li>'
                    + '<li>그 브라우저에서 이 버튼을 다시 누르면 됩니다.</li>'
                    : '<li>You’re in an <b>in-app browser</b> (KakaoTalk, Instagram…). Install isn’t possible here.</li>'
                    + '<li>Open the <span class="ih-key">···</span> menu (top-right or bottom).</li>'
                    + '<li>Choose <b>“Open in Safari”</b> (iOS) or <b>“Open in browser”</b> (Android).</li>'
                    + '<li>Then tap this button again there.</li>';
            }
            if (isIOS) {
                return ko
                    ? '<li>사파리 <b>맨 아래 가운데</b>의 <span class="ih-key">공유 버튼</span>(⬆️ 네모 아이콘)을 누르세요.</li>'
                    + '<li>메뉴를 아래로 내려 <b>‘홈 화면에 추가’</b>를 누르세요.</li>'
                    + '<li>오른쪽 위 <b>‘추가’</b>를 누르면 끝!</li>'
                    : '<li>Tap the <span class="ih-key">Share button</span> (box with ↑) at the bottom of Safari.</li>'
                    + '<li>Scroll down and choose <b>“Add to Home Screen”</b>.</li>'
                    + '<li>Tap <b>“Add”</b> at the top-right.</li>';
            }
            return ko
                ? '<li>브라우저 <span class="ih-key">⋮</span> 메뉴(오른쪽 위)를 여세요.</li>'
                + '<li><b>‘앱 설치’</b> 또는 <b>‘홈 화면에 추가’</b>를 선택하세요.</li>'
                : '<li>Open the browser <span class="ih-key">⋮</span> menu (top-right).</li>'
                + '<li>Choose <b>“Install app”</b> or <b>“Add to Home screen”</b>.</li>';
        }
        function openInstallHelp() {
            if (!installModal || !installSteps) return;
            installSteps.innerHTML = stepsHtml();
            installModal.classList.add('open');
            installModal.setAttribute('aria-hidden', 'false');
        }
        function closeInstallHelp() {
            if (!installModal) return;
            installModal.classList.remove('open');
            installModal.setAttribute('aria-hidden', 'true');
        }

        installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {           // Android / desktop → native install
                deferredPrompt.prompt();
                await deferredPrompt.userChoice;
                deferredPrompt = null;
                installBtn.hidden = true;
                return;
            }
            openInstallHelp();              // iOS / in-app → guided steps
        });

        const imClose = document.getElementById('installModalClose');
        const imBackdrop = document.getElementById('installBackdrop');
        if (imClose) imClose.addEventListener('click', closeInstallHelp);
        if (imBackdrop) imBackdrop.addEventListener('click', closeInstallHelp);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && installModal && installModal.classList.contains('open')) closeInstallHelp();
        });
        window.addEventListener('appinstalled', () => { installBtn.hidden = true; });
    }

    /* ============================================================
       Store — product options, cart & checkout (preview flow)
       Payment is intentionally stubbed: the final step shows a
       "coming soon" dialog instead of charging.
       ============================================================ */
    (function initStore() {
        const storeSec = document.getElementById('store');
        if (!storeSec) return;

        const L = (ko, en) => (currentLang === 'ko' ? ko : en);
        const won = (n) => '₩' + Number(n).toLocaleString('ko-KR');

        const PRODUCT = { id: 'c2e-hoodie', nameKo: 'C2E 크루 후드티', nameEn: 'C2E Crew Hoodie', price: 49000 };
        const COLOR_KO = { Black: '블랙', Slate: '슬레이트', Sand: '샌드' };
        const FREE_SHIP_OVER = 30000;
        const SHIP_FEE = 3000;

        // ----- Product option state -----
        const storePhoto = storeSec.querySelector('.store-photo');
        const mainImg = storeSec.querySelector('.store-photo img');
        const thumbs = [...storeSec.querySelectorAll('.store-thumb')];

        // Adapt the frame to each image: portrait shots fill a 4/5 frame (cover),
        // wide shots (e.g. the collage) match their own ratio so nothing is cropped.
        // Class-based so the browser derives the frame height from the image itself
        // (no dependency on JS reading naturalWidth / load timing).
        function applyFit(thumb) {
            const fit = (thumb && thumb.dataset.fit) || 'cover';
            storePhoto.classList.toggle('fit-natural', fit === 'natural');
        }
        const swatches = [...storeSec.querySelectorAll('.store-swatch')];
        const sizes = [...storeSec.querySelectorAll('.store-size')];
        const qtyVal = document.getElementById('storeQty');
        let qty = 1;

        const activeColor = () => {
            const s = storeSec.querySelector('.store-swatch.is-active');
            return s ? (s.getAttribute('aria-label') || 'Black') : 'Black';
        };
        const activeSize = () => {
            const s = storeSec.querySelector('.store-size.is-active');
            return s ? s.textContent.trim() : 'M';
        };

        // Swap the main image to a thumbnail index
        function setMainByIndex(i) {
            const t = thumbs[i];
            if (!t) return;
            const src = t.querySelector('img') && t.querySelector('img').getAttribute('src');
            if (src && mainImg) mainImg.setAttribute('src', src);
            thumbs.forEach(x => x.classList.remove('is-active'));
            t.classList.add('is-active');
            applyFit(t);
        }
        const activeIndex = () => Math.max(0, thumbs.findIndex(t => t.classList.contains('is-active')));

        // ----- Product image popup (zoom / large view) -----
        const STORE_IMAGES = thumbs.map(t => t.querySelector('img').getAttribute('src'));
        const slb = document.getElementById('storeLightbox');
        const slbImg = document.getElementById('storeLbImg');
        const slbCount = document.getElementById('storeLbCount');
        const slbPrev = document.getElementById('storeLbPrev');
        const slbNext = document.getElementById('storeLbNext');
        let slbIndex = 0;

        function slbShow(i) {
            const n = STORE_IMAGES.length;
            if (!n) return;
            slbIndex = (i + n) % n;
            slbImg.src = STORE_IMAGES[slbIndex];
            if (slbCount) slbCount.textContent = (slbIndex + 1) + ' / ' + n;
            [slbPrev, slbNext].forEach(b => { if (b) b.style.display = n > 1 ? '' : 'none'; });
        }
        function slbOpen(i) {
            slbShow(i);
            slb.classList.add('open');
            slb.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        }
        function slbClose() {
            slb.classList.remove('open');
            slb.setAttribute('aria-hidden', 'true');
            slbImg.src = '';
            document.body.style.overflow = '';
            setMainByIndex(slbIndex); // keep the inline main image in sync with last viewed
        }

        // Thumbnail click → only select/swap the main image (no popup)
        thumbs.forEach((t, i) => t.addEventListener('click', () => setMainByIndex(i)));
        // Only the selected main image opens the zoom popup
        if (storePhoto) storePhoto.addEventListener('click', () => slbOpen(activeIndex()));

        // Popup controls
        const slbCloseBtn = document.getElementById('storeLbClose');
        if (slbCloseBtn) slbCloseBtn.addEventListener('click', slbClose);
        if (slbPrev) slbPrev.addEventListener('click', (e) => { e.stopPropagation(); slbShow(slbIndex - 1); });
        if (slbNext) slbNext.addEventListener('click', (e) => { e.stopPropagation(); slbShow(slbIndex + 1); });
        slb.addEventListener('click', (e) => { if (e.target === slb) slbClose(); });
        // Click the enlarged image again → back to normal
        slbImg.addEventListener('click', slbClose);
        document.addEventListener('keydown', (e) => {
            if (!slb.classList.contains('open')) return;
            if (e.key === 'Escape') slbClose();
            else if (e.key === 'ArrowLeft') slbShow(slbIndex - 1);
            else if (e.key === 'ArrowRight') slbShow(slbIndex + 1);
        });
        let slbTouchX = null;
        slb.addEventListener('touchstart', (e) => { slbTouchX = e.changedTouches[0].clientX; }, { passive: true });
        slb.addEventListener('touchend', (e) => {
            if (slbTouchX === null) return;
            const dx = e.changedTouches[0].clientX - slbTouchX;
            if (Math.abs(dx) > 45) slbShow(slbIndex + (dx < 0 ? 1 : -1));
            slbTouchX = null;
        }, { passive: true });

        applyFit(thumbs.find(t => t.classList.contains('is-active')) || thumbs[0]);

        // Color swatch select
        swatches.forEach(sw => sw.addEventListener('click', () => {
            swatches.forEach(x => x.classList.remove('is-active'));
            sw.classList.add('is-active');
        }));

        // Size select
        sizes.forEach(sz => sz.addEventListener('click', () => {
            sizes.forEach(x => x.classList.remove('is-active'));
            sz.classList.add('is-active');
        }));

        // Quantity stepper
        storeSec.querySelectorAll('[data-qty]').forEach(b => b.addEventListener('click', () => {
            qty = Math.max(1, Math.min(99, qty + (b.dataset.qty === 'inc' ? 1 : -1)));
            if (qtyVal) qtyVal.textContent = qty;
        }));

        // ----- Cart state -----
        let cart = [];
        try { cart = JSON.parse(localStorage.getItem('c2e_cart_v1')) || []; } catch (e) { cart = []; }
        const saveCart = () => { try { localStorage.setItem('c2e_cart_v1', JSON.stringify(cart)); } catch (e) {} };

        const productName = () => L(PRODUCT.nameKo, PRODUCT.nameEn);
        const colorName = (en) => L(COLOR_KO[en] || en, en);
        const subtotal = () => cart.reduce((s, i) => s + i.price * i.qty, 0);
        const shipping = () => { const s = subtotal(); return (s > 0 && s < FREE_SHIP_OVER) ? SHIP_FEE : 0; };
        const totalQty = () => cart.reduce((s, i) => s + i.qty, 0);

        function addToCart(color, size, n) {
            const existing = cart.find(i => i.color === color && i.size === size);
            if (existing) existing.qty += n;
            else cart.push({ id: PRODUCT.id, color, size, qty: n, price: PRODUCT.price });
            saveCart();
            renderAll();
        }

        // ----- Toast -----
        const toastEl = document.getElementById('toast');
        let toastTimer;
        function toast(msg) {
            if (!toastEl) return;
            toastEl.textContent = msg;
            toastEl.hidden = false;
            requestAnimationFrame(() => toastEl.classList.add('show'));
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toastEl.classList.remove('show');
                setTimeout(() => { toastEl.hidden = true; }, 300);
            }, 2200);
        }

        // ----- Cart badge -----
        const cartCount = document.getElementById('cartCount');
        function renderBadge() {
            const n = totalQty();
            if (!cartCount) return;
            cartCount.textContent = n;
            cartCount.hidden = n === 0;
        }

        // ----- Cart drawer render -----
        const cartItemsEl = document.getElementById('cartItems');
        const cartEmptyEl = document.getElementById('cartEmpty');
        const cartFootEl = document.getElementById('cartFoot');
        const cartHeadCount = document.getElementById('cartHeadCount');

        function lineRow(item, idx) {
            const line = item.price * item.qty;
            return (
                '<li class="cart-item" data-idx="' + idx + '">' +
                    '<div class="cart-item-thumb"><img src="image/store/hoodie-1.jpg" alt=""></div>' +
                    '<div class="cart-item-main">' +
                        '<div class="cart-item-top">' +
                            '<span class="cart-item-name">' + productName() + '</span>' +
                            '<button class="cart-item-x" type="button" data-remove="' + idx + '" aria-label="Remove">&times;</button>' +
                        '</div>' +
                        '<span class="cart-item-opt">' + colorName(item.color) + ' · ' + item.size + '</span>' +
                        '<div class="cart-item-bot">' +
                            '<div class="cart-item-qty">' +
                                '<button type="button" data-cq="dec" data-idx="' + idx + '">−</button>' +
                                '<span>' + item.qty + '</span>' +
                                '<button type="button" data-cq="inc" data-idx="' + idx + '">+</button>' +
                            '</div>' +
                            '<span class="cart-item-price">' + won(line) + '</span>' +
                        '</div>' +
                    '</div>' +
                '</li>'
            );
        }

        function renderCart() {
            if (!cartItemsEl) return;
            if (cart.length === 0) {
                cartItemsEl.innerHTML = '';
                if (cartEmptyEl) cartEmptyEl.hidden = false;
                if (cartFootEl) cartFootEl.hidden = true;
                if (cartHeadCount) cartHeadCount.textContent = '';
            } else {
                cartItemsEl.innerHTML = cart.map(lineRow).join('');
                if (cartEmptyEl) cartEmptyEl.hidden = true;
                if (cartFootEl) cartFootEl.hidden = false;
                if (cartHeadCount) cartHeadCount.textContent = '(' + totalQty() + ')';
                setText('cartSubtotal', won(subtotal()));
                setText('cartShip', shipping() === 0 ? L('무료', 'Free') : won(shipping()));
                setText('cartTotal', won(subtotal() + shipping()));
            }
        }

        function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }

        // Cart item interactions (delegated)
        if (cartItemsEl) cartItemsEl.addEventListener('click', (e) => {
            const rm = e.target.closest('[data-remove]');
            if (rm) { cart.splice(+rm.dataset.remove, 1); saveCart(); renderAll(); return; }
            const cq = e.target.closest('[data-cq]');
            if (cq) {
                const i = cart[+cq.dataset.idx];
                if (!i) return;
                i.qty += (cq.dataset.cq === 'inc' ? 1 : -1);
                if (i.qty < 1) cart.splice(+cq.dataset.idx, 1);
                saveCart(); renderAll();
            }
        });

        // ----- Checkout summary render -----
        function renderSummary() {
            const el = document.getElementById('summaryItems');
            if (!el) return;
            el.innerHTML = cart.map(i => (
                '<li class="summary-item">' +
                    '<span class="summary-item-name">' + productName() + ' <em>' + colorName(i.color) + ' · ' + i.size + '</em></span>' +
                    '<span class="summary-item-q">×' + i.qty + '</span>' +
                    '<span class="summary-item-p">' + won(i.price * i.qty) + '</span>' +
                '</li>'
            )).join('');
            setText('sumSubtotal', won(subtotal()));
            setText('sumShip', shipping() === 0 ? L('무료', 'Free') : won(shipping()));
            setText('sumTotal', won(subtotal() + shipping()));
            setText('payTotal', won(subtotal() + shipping()));
        }

        function renderAll() { renderBadge(); renderCart(); renderSummary(); }

        // ----- Overlay open/close -----
        const drawer = document.getElementById('cartDrawer');
        const checkout = document.getElementById('checkoutModal');
        const soon = document.getElementById('soonModal');
        const overlays = { cart: drawer, checkout: checkout, soon: soon };

        function anyOpen() { return Object.values(overlays).some(o => o && o.classList.contains('open')); }
        function open(el) {
            if (!el) return;
            el.classList.add('open');
            el.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        }
        function close(el) {
            if (!el) return;
            el.classList.remove('open');
            el.setAttribute('aria-hidden', 'true');
            if (!anyOpen()) document.body.style.overflow = '';
        }

        // data-close buttons/backdrops
        document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => close(overlays[b.dataset.close])));
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (soon && soon.classList.contains('open')) return close(soon);
            if (checkout && checkout.classList.contains('open')) return close(checkout);
            if (drawer && drawer.classList.contains('open')) return close(drawer);
        });

        // ----- Wire buttons -----
        const cartBtn = document.getElementById('cartBtn');
        if (cartBtn) cartBtn.addEventListener('click', () => open(drawer));

        const addBtn = document.getElementById('addToCart');
        if (addBtn) addBtn.addEventListener('click', () => {
            addToCart(activeColor(), activeSize(), qty);
            toast(L(qty + '개를 장바구니에 담았어요', 'Added ' + qty + ' to cart'));
            open(drawer);
        });

        const buyBtn = document.getElementById('buyNow');
        if (buyBtn) buyBtn.addEventListener('click', () => {
            addToCart(activeColor(), activeSize(), qty);
            open(checkout);
        });

        const cartCheckoutBtn = document.getElementById('cartCheckout');
        if (cartCheckoutBtn) cartCheckoutBtn.addEventListener('click', () => {
            if (cart.length === 0) return;
            close(drawer);
            open(checkout);
        });

        // Fake "find address"
        const zipBtn = document.querySelector('.zip-btn');
        if (zipBtn) zipBtn.addEventListener('click', () => toast(L('주소 검색은 준비중이에요', 'Address search coming soon')));

        // Final payment → coming soon
        const payBtn = document.getElementById('payBtn');
        const checkoutForm = document.getElementById('checkoutForm');
        const agreeChk = document.getElementById('agreeChk');
        if (payBtn) payBtn.addEventListener('click', () => {
            if (cart.length === 0) { toast(L('장바구니가 비어 있어요', 'Your cart is empty')); return; }
            if (checkoutForm && !checkoutForm.checkValidity()) { checkoutForm.reportValidity(); return; }
            if (agreeChk && !agreeChk.checked) { toast(L('결제 동의에 체크해주세요', 'Please agree to proceed')); return; }
            const note = document.getElementById('soonOrder');
            if (note) note.textContent = L(
                totalQty() + '개 · 결제 예정 금액 ' + won(subtotal() + shipping()),
                totalQty() + ' item(s) · ' + won(subtotal() + shipping()) + ' due'
            );
            open(soon);
        });

        // Coming-soon product cards
        document.querySelectorAll('.store-card').forEach(c => c.addEventListener('click', () => {
            toast(L('출시 예정 상품이에요 🙌', 'Coming soon 🙌'));
        }));

        // Re-render dynamic text on language switch
        window.c2eOnLang = () => renderAll();

        renderAll();
    })();

    /* ---------- Console branding ---------- */
    console.log('%c C2E Crew ', 'background:#00c6ff; color:#04070d; font-size:20px; padding:10px; border-radius:4px;');
});
