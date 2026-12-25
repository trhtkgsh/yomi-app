'use strict';
// What the C# side asks of the browser. Nothing here sends anything: only files of this site are read.
(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    const touch = matchMedia('(pointer: coarse)').matches;
    const assets = (self.assetsManifest?.assets ?? []);
    const TEXTS = 'yomi-texts', PERUSHIM = 'yomi-perushim';
    const later = navigator.serviceWorker;
    let net = null;                       // the C# object that hears of what happens here
    const tell = (name, ...values) => net?.invokeMethodAsync(name, ...values);

    // ---- what is kept
    const books = new Map(assets.filter(a => /^texts\/.*\.gz$/.test(a.url)).map(a => [a.url.slice(6, -3), a]));
    // The sum stands in the name, so a text that was corrected in a new version is brought again.
    const nameOf = a => `${a.url}?v=${encodeURIComponent(a.hash.slice(7, 19))}`;
    const bytesOf = async response => new Uint8Array(await response.arrayBuffer());

    let dafHost = null;

    async function bring(asset, cache) {
        // The sum is checked too: a filter or a hotel's sign-in page may answer in the place of the file.
        const response = await fetch(nameOf(asset), { integrity: asset.hash });
        if (!response.ok) throw new Error(`${response.status} ${asset.url}`);
        await cache?.put(nameOf(asset), response.clone());
        return response;
    }

    /** True when the app itself is kept too, by the service worker. */
    async function shellKept() {
        const place = await later.register('service-worker.js', { updateViaCache: 'none' });
        if (place.active) return true;
        const worker = place.installing ?? place.waiting;
        return new Promise(answer => {
            const check = () => { if (worker.state === 'activated') answer(true); else if (worker.state === 'redundant') answer(false); };
            worker.addEventListener('statechange', check);
            check();
        });
    }

    /** 1 when everything is kept, 0 when it stopped in the middle, and -1 when this browser cannot keep files. */
    async function saveAll() {
        if (!later || !self.caches) return -1;
        const cache = await caches.open(TEXTS);
        const kept = new Set((await cache.keys()).map(r => { const u = new URL(r.url); return u.pathname.split('/').slice(-2).join('/') + u.search; }));
        const all = [...books.values()], missing = all.filter(a => !kept.has(nameOf(a)));
        let done = all.length - missing.length, last = -1;
        const take = async () => {
            for (let asset; (asset = missing.shift());) {
                await bring(asset, cache);
                const percent = Math.floor(++done * 100 / all.length);
                if (percent !== last) tell('Saved', last = percent);
            }
        };
        try {
            await Promise.all(Array.from({ length: 6 }, take));
        } catch (problem) {
            missing.length = 0;
            console.warn('Texts:', problem);
            return 0;
        }
        const wanted = new Set(all.map(nameOf));
        for (const request of await cache.keys()) {
            const u = new URL(request.url);
            if (!wanted.has(u.pathname.split('/').slice(-2).join('/') + u.search)) await cache.delete(request);
        }
        return await shellKept().catch(() => false) ? 1 : 0;
    }

    // ---- the way back
    let depth = 0, want = 0, moving = false;
    function settle() {
        if (moving || depth === want) return;
        if (want > depth) { history.pushState({ depth: ++depth }, ''); settle(); }
        else { moving = true; history.go(want - depth); }
    }
    addEventListener('popstate', e => {
        depth = e.state?.depth ?? 0;
        if (moving) { moving = false; settle(); return; }
        want = depth;
        tell('WentBack', depth);
    });

    // ---- the reader
    let awake = null;
    async function keepAwake(on) {
        try {
            if (on) awake = await navigator.wakeLock?.request('screen');
            else { await awake?.release(); awake = null; }
        } catch { /* The phone may refuse, when its battery is low. */ }
    }

    function reader(box, me) {
        const lines = () => box.getElementsByClassName('line');
        let held = false, moved = 0, seen = 0, frame = 0, speed = 8, at = 0, last = 0;

        function first() {
            const all = lines(), top = box.getBoundingClientRect().top + 4;
            let from = 0, to = all.length - 1;
            while (from < to) {
                const middle = (from + to) >> 1;
                if (all[middle].getBoundingClientRect().bottom > top) to = middle; else from = middle + 1;
            }
            return from;
        }

        /** How many characters of the line stand before the place that was touched. */
        function charactersBefore(line, x, y) {
            let node, offset;
            if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); node = p?.offsetNode; offset = p?.offset; }
            else { const r = document.caretRangeFromPoint?.(x, y); node = r?.startContainer; offset = r?.startOffset; }
            if (!node || !line.contains(node)) return -1;
            const before = document.createRange();
            before.selectNodeContents(line);
            before.setEnd(node, offset);
            return before.toString().length;
        }

        box.addEventListener('click', e => {
            const line = e.target.closest?.('.line');
            if (!line || !getSelection().isCollapsed) return;
            const note = e.target.closest?.('.ref');
            me.invokeMethodAsync('Touched', [...lines()].indexOf(line), charactersBefore(line, e.clientX, e.clientY), note ? [...line.querySelectorAll('.ref')].indexOf(note) : -1);
        });
        const hold = on => () => { held = on; moved = performance.now(); };
        box.addEventListener('touchstart', hold(true), { passive: true });
        box.addEventListener('touchend', hold(false), { passive: true });
        box.addEventListener('touchcancel', hold(false), { passive: true });
        box.addEventListener('wheel', hold(false), { passive: true });
        box.addEventListener('scroll', () => {
            clearTimeout(seen);
            seen = setTimeout(() => box.isConnected && me.invokeMethodAsync('ScrolledTo', first()), 200);
        }, { passive: true });

        function step(now) {
            frame = requestAnimationFrame(step);
            const seconds = last ? Math.min((now - last) / 1000, 0.1) : 0;
            last = now;
            // The list still runs from a push of the finger: it is left alone until it rests.
            if (Math.abs(box.scrollTop - at) > 1.5) { at = box.scrollTop; moved = now; }
            if (held || now - moved < 200) return;
            if (box.scrollTop + box.clientHeight >= box.scrollHeight - 1) { stop(); me.invokeMethodAsync('ScrollEnded'); return; }
            // From 6 to about 90 points a second. The place is kept here with its fraction, because the browser may round it.
            at += seconds * 6 * 1.153 ** (speed - 1);
            box.scrollTop = at;
        }
        function stop() {
            cancelAnimationFrame(frame);
            frame = 0;
            keepAwake(false);
        }
        return box.yomi = {
            first,
            to: index => { const line = lines()[index]; if (line) box.scrollTop += line.getBoundingClientRect().top - box.getBoundingClientRect().top - 2; },
            speed: value => { speed = value; },
            scroll: on => {
                stop();
                if (!on) return;
                at = box.scrollTop; last = moved = 0;
                keepAwake(true);
                frame = requestAnimationFrame(step);
            },
        };
    }

    let picked = [];

    self.yomi = {
        read: name => localStorage.getItem(name),
        write: (name, text) => localStorage.setItem(name, text),
        delete: name => localStorage.removeItem(name),

        isDark: () => matchMedia('(prefers-color-scheme: dark)').matches,
        paint(color, dark) {
            document.documentElement.style.background = document.body.style.background = color;
            document.querySelector('meta[name=theme-color]').content = color;
            document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
            localStorage.setItem('yomi.paint', color);
        },
        depth(value) { want = value; settle(); },
        installed: () => installed || !ios,

        books: () => [...books.keys()],
        async text(id) {
            const cache = await self.caches?.open(TEXTS), asset = books.get(id);
            return bytesOf(await cache?.match(nameOf(asset)) ?? await bring(asset, cache));
        },
        saveAll,
        file: async name => bytesOf(await fetch(name)),

        async perushim() {
            const names = (await (await self.caches?.open(PERUSHIM))?.keys() ?? []).map(r => new URL(r.url).pathname.split('/').slice(-2));
            const whole = new Set(names.filter(n => n[1] === '').map(n => n[0]));
            return names.filter(n => n[1] !== '' && whole.has(n[0])).map(n => n.join('/'));
        },
        async perush(pack, file) {
            const kept = await (await caches.open(PERUSHIM)).match(`kept/${pack}/${file}`);
            return kept ? bytesOf(kept) : null;
        },
        keepPerush: async (pack, file, bytes) => (await caches.open(PERUSHIM)).put(`kept/${pack}/${file}`, new Response(bytes)),
        async dropPerush(pack) {
            const cache = await caches.open(PERUSHIM);
            // First the mark that the package is whole.
            await cache.delete(`kept/${pack}/`);
            for (const request of await cache.keys())
                if (new URL(request.url).pathname.split('/').at(-2) === pack) await cache.delete(request);
        },
        // The printed daf has a page of its own inside a frame.
        daf(frame, me, html) {
            dafHost = me;
            frame.srcdoc = html;
        },
        dafSays: message => void dafHost.invokeMethodAsync('Hear', message),
        dafRun: (frame, name, given) => void frame.contentWindow.Daf[name](...JSON.parse(`[${given}]`)),
        dafFonts: (page, faces) => Promise.all(faces.map(async ([family, weight, file]) => {
            const face = new page.defaultView.FontFace(family, await (await fetch(`fonts/${file}`)).arrayBuffer(), { weight });
            page.fonts.add(await face.load());
        })).catch(() => { }),
        async fetchPerushim(id, me) {
            const response = await fetch(`../perushim/${id}.yomi`);
            if (!response.ok) throw new Error(`${response.status}`);
            const size = +response.headers.get('content-length'), parts = [];
            let got = 0, last = -1;
            for (const from = response.body.getReader(); ;) {
                const { done, value } = await from.read();
                if (done) break;
                parts.push(value);
                got += value.length;
                const percent = size ? Math.min(100, Math.floor(got * 100 / size)) : 0;
                if (percent !== last) me.invokeMethodAsync('Brought', last = percent);
            }
            return bytesOf(new Response(new Blob(parts)));
        },

        pick: many => new Promise(answer => {
            const input = Object.assign(document.createElement('input'), { type: 'file', multiple: many, hidden: true });
            const finish = async files => {
                picked = await Promise.all([...files].map(async f => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
                input.remove();
                answer(picked.map(p => p.name));
            };
            input.addEventListener('change', () => finish(input.files));
            input.addEventListener('cancel', () => finish([]));
            document.body.append(input);
            input.click();
        }),
        picked(index) {
            const { bytes } = picked[index];
            picked[index] = null;
            return bytes;
        },
        async save(name, text) {
            const file = new File([text], name, { type: 'application/json' });
            if (touch && navigator.canShare?.({ files: [file] }))
                try {
                    await navigator.share({ files: [file] });
                    return true;
                } catch (problem) {
                    if (problem.name === 'AbortError') return false;
                }
            const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 60000);
            return true;
        },
        async share(text, title) {
            if (touch && navigator.share)
                try {
                    await navigator.share({ text, title });
                    return 'shared';
                } catch (problem) {
                    if (problem.name === 'AbortError') return '';
                }
            try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
        },
        // Where the browser does not let the page copy, the text is selected, and the phone itself offers to copy it.
        async copy(id) {
            const from = document.getElementById(id);
            try { await navigator.clipboard.writeText(from.textContent); return true; } catch { getSelection().selectAllChildren(from); return false; }
        },
        paste: async () => { try { return await navigator.clipboard.readText(); } catch { return null; } },
        open: address => { window.open(address, '_blank', 'noopener'); },

        reader,
        readerTo: (box, line) => box.yomi?.to(line),
        readerFirst: box => box.yomi?.first() ?? 0,
        readerSpeed: (box, speed) => box.yomi?.speed(speed),
        readerScroll: (box, on) => box.yomi?.scroll(on),
        blur: () => document.activeElement?.blur(),

        async follow(me) {
            net = me;
            navigator.storage?.persist?.().catch(() => { });
            matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => tell('DarkChanged'));
            addEventListener('online', () => tell('Connected'));
            document.addEventListener('visibilitychange', () => tell(document.hidden ? 'Hidden' : 'Returned'));
            addEventListener('pagehide', () => tell('Hidden'));
            if (!later) return;
            try {
                const place = await later.register('service-worker.js', { updateViaCache: 'none' });
                const check = worker => { if (worker?.state === 'installed' && later.controller) tell('NewVersion'); };
                const watch = worker => worker?.addEventListener('statechange', () => check(worker));
                check(place.waiting);
                watch(place.installing);
                place.addEventListener('updatefound', () => watch(place.installing));
                document.addEventListener('visibilitychange', () => { if (!document.hidden) place.update().catch(() => { }); });
            } catch (problem) {
                console.warn('Offline:', problem);
            }
        },
        async update() {
            const place = await later?.getRegistration();
            if (place && !place.waiting) await place.update().catch(() => { });
            if (!place?.waiting) { location.reload(); return; }
            later.addEventListener('controllerchange', () => location.reload(), { once: true });
            place.waiting.postMessage('now');
        },
    };

    // ---- the start
    document.documentElement.style.background = document.body.style.background = localStorage.getItem('yomi.paint') ?? '';
    history.replaceState({ depth: 0 }, '');
    const start = () => {
        document.getElementById('guide').hidden = true;
        document.getElementById('app').hidden = false;
        // Without a network on the first visit nothing can be opened, and it is said. Not every failure comes back from start().
        const failed = () => {
            if (net) return;
            document.getElementById('app').hidden = true;
            document.getElementById('failed').hidden = false;
        };
        addEventListener('unhandledrejection', failed);
        Blazor.start().catch(failed);
    };
    // In Safari itself the marks would be kept apart from those of the icon, and may be deleted after a week.
    if (ios && !installed && localStorage.getItem('yomi.here') !== '1') {
        document.getElementById('app').hidden = true;
        document.getElementById('guide').hidden = false;
        document.getElementById('here').addEventListener('click', () => { localStorage.setItem('yomi.here', '1'); start(); });
    } else start();
})();
