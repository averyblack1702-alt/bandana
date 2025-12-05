// Helper: safe query
function q(selector) { return document.querySelector(selector); }
function qAll(selector) { return Array.from(document.querySelectorAll(selector)); }

// Small toast utility to replace alert()
function _ensureToastContainer(){
    let c = document.getElementById('fw-toast-container');
    if(c) return c;
    c = document.createElement('div');
    c.id = 'fw-toast-container';
    c.style.position = 'fixed';
    c.style.left = '50%';
    c.style.bottom = '24px';
    c.style.transform = 'translateX(-50%)';
    c.style.zIndex = 99999;
    c.style.display = 'flex';
    c.style.flexDirection = 'column';
    c.style.gap = '10px';
    document.body.appendChild(c);
    return c;
}

function showToast(message, opts={}){
    const duration = opts.duration || 2200;
    const container = _ensureToastContainer();
    const t = document.createElement('div');
    t.textContent = message;
    t.style.background = 'linear-gradient(180deg, rgba(0,0,0,0.8), rgba(0,0,0,0.85))';
    t.style.color = 'white';
    t.style.padding = '10px 14px';
    t.style.borderRadius = '8px';
    t.style.boxShadow = '0 8px 24px rgba(0,0,0,0.6)';
    t.style.maxWidth = 'min(90vw,720px)';
    t.style.opacity = '0';
    t.style.transition = 'opacity 220ms ease, transform 220ms ease';
    t.style.transform = 'translateY(6px)';
    container.appendChild(t);
    // reveal
    requestAnimationFrame(()=>{ t.style.opacity='1'; t.style.transform='translateY(0)'; });
    const to = setTimeout(()=>{
        t.style.opacity='0'; t.style.transform='translateY(6px)';
        setTimeout(()=>{ try{ t.remove(); }catch(e){} if(opts.onClose) opts.onClose(); },240);
    }, duration);
    return { dismiss: ()=>{ clearTimeout(to); t.remove(); if(opts.onClose) opts.onClose && opts.onClose(); } };
}
// Sign In button functionality - redirect to login page
const signInBtn = q('.sign-in-btn');
if (signInBtn) {
    signInBtn.addEventListener('click', function() {
        window.location.href = 'login.html';
    });
}

// Primary email input reference
const primaryEmailInput = q('.email-input');

// Redirect helper: navigate to auth page with email param
function goToAuthWithEmail(email) {
    const base = 'auth.html';
    const url = email ? `${base}?email=${encodeURIComponent(email)}` : base;
    window.location.href = url;
}

// Attach redirect behavior to all Get Started buttons on landing/footer (but NOT the create-password button on auth page)
if (!window.location.pathname.endsWith('auth.html')) {
    qAll('.get-started-btn').forEach(btn => {
        if (btn.classList.contains('create-password-btn')) return; // skip auth page create button
        btn.addEventListener('click', function (e) {
            // Look for an email input inside the same container, otherwise use the primary one
            const containerEmail = btn.parentElement ? btn.parentElement.querySelector('.email-input') : null;
            const email = (containerEmail && containerEmail.value) ? containerEmail.value.trim() : (primaryEmailInput ? primaryEmailInput.value.trim() : '');
            if (!email) {
                showToast('Please enter your email address to continue.');
                (containerEmail || primaryEmailInput)?.focus();
                return;
            }
            goToAuthWithEmail(email);
        });
    });

    // Pressing Enter in any email input should redirect as well
    qAll('.email-input').forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                const localBtn = input.parentElement ? input.parentElement.querySelector('.get-started-btn') : null;
                (localBtn || q('.get-started-btn'))?.click();
            }
        });
    });

    // Sign-in button: if an email is present in the primary input, include it; otherwise go to auth page blank
    if (signInBtn) {
        signInBtn.addEventListener('click', function() {
            const email = primaryEmailInput ? primaryEmailInput.value.trim() : '';
            goToAuthWithEmail(email);
        });
    }
}

// Side icons functionality
qAll('.icon-btn').forEach((btn, index) => {
    btn.addEventListener('click', function() {
        const icons = ['Camera', 'Chat', 'Settings'];
        showToast(`${icons[index] || 'Action'} button clicked`);
    });
});

// Movie card hover effect
qAll('.movie-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
        this.style.transform = 'scale(1.05)';
    });

    card.addEventListener('mouseleave', function() {
        this.style.transform = 'scale(1)';
    });
});

// FAQ Accordion functionality
qAll('.faq-question').forEach(question => {
    question.addEventListener('click', function() {
        const faqItem = this.parentElement;

        // Close other open items
        qAll('.faq-item.active').forEach(item => {
            if (item !== faqItem) {
                item.classList.remove('active');
            }
        });

        // Toggle current item
        faqItem.classList.toggle('active');
    });
});

// Footer: additional handlers for email/get-started specifically in footer
const footerGet = q('.footer-get-started');
const footerEmail = q('.footer-email-input');
if (footerGet) {
    footerGet.addEventListener('click', function() {
        const email = footerEmail ? footerEmail.value : '';
        if (email && email.trim()) {
            showToast(`Thanks — we'll send a welcome email to ${email}`);
        } else {
            showToast('Please enter a valid email address');
        }
    });
}

console.log('FlixWave loaded successfully');

// Inject profile button into navbar on pages when user is signed in
function ensureProfileButton() {
    try {
        const user = JSON.parse(localStorage.getItem('flixwave_user') || 'null');
        const nav = q('.navbar');
        if (!nav) return;
        const existing = nav.querySelector('.profile-btn');
        if (user) {
            if (!existing) {
                const a = document.createElement('a');
                a.href = 'profile.html';
                a.className = 'profile-btn';
                a.title = 'Account';
                a.innerText = '👤';
                nav.appendChild(a);
            }
            // hide sign-in button if present
            const signIn = nav.querySelector('.sign-in-btn');
            if (signIn) signIn.style.display = 'none';
        } else {
            if (existing) existing.remove();
            const signIn = nav.querySelector('.sign-in-btn');
            if (signIn) signIn.style.display = '';
        }
    } catch (e) { /* ignore */ }
}

document.addEventListener('DOMContentLoaded', ensureProfileButton);

// Listen for storage changes (other tabs) and update navbar accordingly
window.addEventListener('storage', function (e) {
    if (e.key === 'flixwave_user') ensureProfileButton();
});

// ---------- Auth page handlers ----------
// Prefill and behavior for auth.html
function getQueryParam(name) {
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get(name) || '';
    } catch (e) {
        return '';
    }
}

if (window.location.pathname.endsWith('auth.html')) {
    const sentEmailEl = q('#sent-email');
    const authEmail = q('#auth-email');
    const prefill = getQueryParam('email');
    if (prefill) {
        if (sentEmailEl) sentEmailEl.textContent = prefill;
        if (authEmail) authEmail.value = prefill;
    } else {
        if (sentEmailEl) sentEmailEl.textContent = 'the email you provided';
    }

    const passwordForm = q('#password-form');
    if (passwordForm) {
        passwordForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const email = authEmail ? authEmail.value.trim() : '';
            const pw = q('#auth-password') ? q('#auth-password').value : '';
            const pw2 = q('#auth-password-confirm') ? q('#auth-password-confirm').value : '';

            if (!email) { showToast('Please enter your email.'); return; }
            if (pw.length < 6) { showToast('Password must be at least 6 characters.'); return; }
            if (pw !== pw2) { showToast('Passwords do not match.'); return; }

            // Simulate account creation success
            showToast('Password created successfully. Redirecting to FlixWave...');
            // small delay then redirect to homepage
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 700);
        });
    }

    // Back button behavior: go back if possible, otherwise go to index
    const backBtn = q('.back-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function () {
            // If there is a browsing history, go back; otherwise land on index
            try {
                if (document.referrer) {
                    history.back();
                } else {
                    window.location.href = 'index.html';
                }
            } catch (e) {
                window.location.href = 'index.html';
            }
        });
    }
}

// ---------- TMDB API Key helpers (Hardcoded) ----------

// Hardcoded TMDB API Key
const TMDB_API_KEY = 'b666ecca73a65210785a135c56a0db90';

function setTmdbApiKey(page, key) {
    // No-op for backward compatibility
}

function getTmdbApiKey(page) {
    return TMDB_API_KEY;
}

function clearTmdbApiKey(page) {
    // No-op for backward compatibility
}



// TMDB fetch helper: given a movie ID and the page context ('index'|'dashboard'), return full poster URL
async function fetchPoster(movieId, opts = {}) {
    const page = opts.page || 'index';
    const size = opts.size || 'w500';
    const key = getTmdbApiKey(page);
    if (!key) throw new Error(`TMDB API key not set for page: ${page}`);

    const url = `https://api.themoviedb.org/3/movie/${movieId}?api_key=${encodeURIComponent(key)}&language=en-US`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TMDB response ${res.status}`);
    const data = await res.json();
    if (!data || !data.poster_path) return null;
    return `https://image.tmdb.org/t/p/${size}${data.poster_path}`;
}

// Convenience: search movies by query and return first poster URL
async function fetchPosterByQuery(query, opts = {}) {
    const page = opts.page || 'index';
    const size = opts.size || 'w500';
    const key = getTmdbApiKey(page);
    if (!key) throw new Error(`TMDB API key not set for page: ${page}`);
    const url = `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(key)}&query=${encodeURIComponent(query)}&page=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TMDB search response ${res.status}`);
    const data = await res.json();
    const m = data && data.results && data.results[0];
    if (!m || !m.poster_path) return null;
    return `https://image.tmdb.org/t/p/${size}${m.poster_path}`;
}

// Expose helpers to window for console usage and for other scripts
window.tmdb = {
    setApiKey: setTmdbApiKey,
    getApiKey: getTmdbApiKey,
    clearApiKey: clearTmdbApiKey,
    fetchPoster,
    fetchPosterByQuery,
};

// ---------------- Subscription helpers ----------------
function addDaysToISO(isoDate, days) {
    if (!isoDate) return null;
    const d = new Date(isoDate);
    d.setDate(d.getDate() + Number(days));
    return d.toISOString();
}

function computeSubscriptionStatus(user) {
    // Returns { status, remainingDays, nextBillingISO, details }
    if (!user || !user.subscription) return { status: 'No subscription yet' };
    const sub = user.subscription;
    const now = new Date();

    // If paid and active, compute next billing date from paidAt
    if (sub.active && sub.payment && sub.payment.paidAt) {
        const paidAt = new Date(sub.payment.paidAt);
        // default billing cycle: 30 days
        const billingDays = sub.billingDays || 30;
        const nextBilling = new Date(paidAt);
        nextBilling.setDate(nextBilling.getDate() + billingDays);
        const msRemaining = nextBilling - now;
        const remainingDays = msRemaining > 0 ? Math.ceil(msRemaining / (1000*60*60*24)) : 0;
        return {
            status: remainingDays > 0 ? 'Active' : 'Expired',
            remainingDays: remainingDays,
            nextBillingISO: nextBilling.toISOString(),
            details: { billingDays }
        };
    }

    // If user selected a plan (may be on free trial)
    if (sub.selectedDate) {
        const selected = new Date(sub.selectedDate);
        // default trial: 7 days
        const trialDays = sub.trialDays || 7;
        const trialEnd = new Date(selected);
        trialEnd.setDate(trialEnd.getDate() + trialDays);
        if (now < trialEnd) {
            const msRemaining = trialEnd - now;
            const remainingDays = Math.ceil(msRemaining / (1000*60*60*24));
            return {
                status: 'On Free Trial',
                remainingDays: remainingDays,
                trialEndsISO: trialEnd.toISOString(),
                details: { trialDays }
            };
        }
        // trial ended and not active
        return { status: 'No subscription yet' };
    }

    return { status: 'No subscription yet' };
}

// Expose helper for pages
window.computeSubscriptionStatus = computeSubscriptionStatus;


// ---------- AUTO-LOAD MOVIE POSTERS ON PAGE LOAD ----------

// Popular movie queries to fetch posters for trending section
const trendingQueries = [
    'Action',
    'Crime',
    'Sci-Fi',
    'Comedy',
    'Romance',
    'Horror',
    'Documentary',
    'Animation'
];

// Fetch poster images and populate movie cards on page load
async function loadTrendingPosters() {
    const cards = qAll('.movie-card');
    if (cards.length === 0) return; // No cards to populate

    // Build tasks to fetch posters per card using its dataset.query fallback
    const tasks = cards.map((card, idx) => async () => {
        const hint = card.dataset.query || card.id || trendingQueries[idx % trendingQueries.length];
        try {
            const posterUrl = await fetchPosterByQuery(hint, { page: 'dashboard', size: 'w342' });
            if (!posterUrl) return;
            const posterEl = card.querySelector('.movie-poster');
            if (posterEl) {
                posterEl.style.backgroundImage = `url('${posterUrl}')`;
                posterEl.style.backgroundSize = 'cover';
                posterEl.style.backgroundPosition = 'center';
                posterEl.style.cursor = 'pointer';
                // add overlay inside poster for readability
                let overlay = posterEl.querySelector('.poster-overlay');
                if (!overlay) {
                    overlay = document.createElement('div');
                    overlay.className = 'poster-overlay';
                    overlay.style.position = 'absolute';
                    overlay.style.inset = '0';
                    overlay.style.background = 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.8) 100%)';
                    overlay.style.borderRadius = '8px';
                    posterEl.style.position = 'relative';
                    posterEl.appendChild(overlay);
                }
                // set title label inside info area if present
                const info = card.querySelector('.movie-info');
                if (info) {
                    const label = info.querySelector('.movie-title') || document.createElement('div');
                    label.className = 'movie-title';
                    label.textContent = hint;
                    if (!info.contains(label)) info.appendChild(label);
                }
            } else {
                // fallback to card background
                card.style.backgroundImage = `url('${posterUrl}')`;
                card.style.backgroundSize = 'cover';
                card.style.backgroundPosition = 'center';
                card.style.cursor = 'pointer';
                card.textContent = '';
                card.style.position = 'relative';
                const overlay = document.createElement('div');
                overlay.style.position = 'absolute';
                overlay.style.inset = '0';
                overlay.style.background = 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.8) 100%)';
                overlay.style.borderRadius = '8px';
                card.appendChild(overlay);
                const label = document.createElement('div');
                label.textContent = hint;
                label.style.position = 'absolute';
                label.style.bottom = '12px';
                label.style.left = '12px';
                label.style.fontSize = '14px';
                label.style.fontWeight = 'bold';
                label.style.color = 'white';
                label.style.zIndex = '2';
                card.appendChild(label);
            }
        } catch (err) {
            console.error(`Failed to load poster for ${hint}:`, err);
        }
    });

    // Run tasks with limited concurrency to avoid hitting TMDB too hard
    const CONCURRENCY = 6;
    for (let i = 0; i < tasks.length; i += CONCURRENCY) {
        const batch = tasks.slice(i, i + CONCURRENCY).map(fn => fn());
        await Promise.all(batch);
        // small pause between batches
        await new Promise(r => setTimeout(r, 120));
    }
}

// Auto-load on page load (index and dashboard pages)
// Populate dashboard rows dynamically (if on dashboard.html)
function populateDashboardRows(options = {}) {
    const perTrack = options.perTrack || 200; // default per track
    const maxTotal = options.maxTotal || 2000;
    const tracks = Array.from(document.querySelectorAll('.movie-track'));
    if (!tracks || tracks.length === 0) return;
    // Compute per-track such that we don't exceed maxTotal
    const allowedPerTrack = Math.max(1, Math.floor(maxTotal / tracks.length));
    const finalPerTrack = Math.min(perTrack, allowedPerTrack);
    tracks.forEach((track, idx) => {
        // If track already has many children, skip adding more to avoid duplication
        if (track.children && track.children.length >= finalPerTrack) return;
        for (let i = 0; i < finalPerTrack; i++) {
            const card = document.createElement('div');
            card.className = 'movie-card';
            // Provide dataset query as a hint for fetching; use track id or fallback trending
            const hint = track.dataset.query || track.id || (`${trendingQueries[idx % trendingQueries.length]} ${i+1}`);
            card.dataset.query = hint;

            // Create structured inner markup so movies look like browse cards
            const poster = document.createElement('div');
            poster.className = 'movie-poster';
            poster.style.borderRadius = '8px';
            poster.style.minHeight = '180px';

            const info = document.createElement('div');
            info.className = 'movie-info';
            const title = document.createElement('div');
            title.className = 'movie-title';
            title.textContent = hint;
            info.appendChild(title);

            card.appendChild(poster);
            card.appendChild(info);

            // sizing for dashboard cards: preserve previous sizing to avoid UI changes
            card.style.minWidth = '160px';
            card.style.height = '240px';
            card.style.borderRadius = '8px';
            track.appendChild(card);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadTrendingPosters();
    // On dashboard, populate each track with 10 cards
    if (window.location.pathname.endsWith('dashboard.html')) {
        populateDashboardRows({ perTrack: 10, maxTotal: 1000 });
        // populate tracks with real TMDB data where possible
        try { populateTracksFromTmdb(10).catch(()=>{}); } catch(e){}
    }
});

// Populate dashboard tracks by fetching TMDB lists per-track.
async function populateTracksFromTmdb(perTrack = 10) {
    const key = getTmdbApiKey('dashboard');
    if (!key) return;
    const tracks = Array.from(document.querySelectorAll('.movie-track'));
    if (!tracks.length) return;

    const genreIdMap = {
        action: 28,
        drama: 18,
        scifi: 878,
        comedy: 35,
        crime: 80,
        horror: 27,
        documentary: 99,
        animation: 16,
    };

    // helper to fetch a discover page
    async function fetchDiscover(url) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('TMDB discover failed');
        return await res.json();
    }

    // For each track, decide endpoint and populate
    for (const track of tracks) {
        const id = (track.id || '').toLowerCase();
        let url = null;
        if (id.includes('upcoming')) {
            url = `https://api.themoviedb.org/3/movie/upcoming?api_key=${encodeURIComponent(key)}&page=1`;
        } else if (id.includes('hollywood')) {
            url = `https://api.themoviedb.org/3/discover/movie?api_key=${encodeURIComponent(key)}&with_original_language=en&page=1&sort_by=popularity.desc`;
        } else if (id.includes('series') || id.includes('tv')) {
            url = `https://api.themoviedb.org/3/discover/tv?api_key=${encodeURIComponent(key)}&page=1&sort_by=popularity.desc`;
        } else {
            // try matching known genre keywords
            for (const keyName of Object.keys(genreIdMap)) {
                if (id.includes(keyName)) { url = `https://api.themoviedb.org/3/discover/movie?api_key=${encodeURIComponent(key)}&with_genres=${genreIdMap[keyName]}&page=1&sort_by=popularity.desc`; break; }
            }
        }
        try {
            let data = null;
            if (url) data = await fetchDiscover(url);
            else {
                // fallback to popular
                data = await fetchDiscover(`https://api.themoviedb.org/3/movie/popular?api_key=${encodeURIComponent(key)}&page=1`);
            }
            const results = data && data.results ? data.results.slice(0, perTrack) : [];
            // clear existing children and append structured cards
            track.innerHTML = '';
            results.forEach(m => {
                const card = document.createElement('div');
                card.className = 'movie-card';
                card.dataset.tmdbId = m.id;
                card.dataset.query = m.title || m.name || '';

                const poster = document.createElement('div');
                poster.className = 'movie-poster';
                if (m.poster_path) poster.style.backgroundImage = `url('https://image.tmdb.org/t/p/w342${m.poster_path}')`;
                poster.style.borderRadius = '8px';

                const info = document.createElement('div');
                info.className = 'movie-info';
                const title = document.createElement('div');
                title.className = 'movie-title';
                title.textContent = m.title || m.name || '';
                info.appendChild(title);

                card.appendChild(poster);
                card.appendChild(info);
                track.appendChild(card);
            });
        } catch (err) {
            console.error('populateTracksFromTmdb failed for', track.id, err);
        }
    }
    // After populating tracks, optionally re-run poster loader for any missing posters
    await loadTrendingPosters();
}

// ===== HAMBURGER MENU FUNCTIONALITY =====
function initHamburgerMenu() {
    const hamburgerBtn = q('.hamburger-btn');
    const sidebarMenu = q('.sidebar-menu');
    const sidebarOverlay = q('.sidebar-overlay');
    
    if (!hamburgerBtn || !sidebarMenu || !sidebarOverlay) return;
    
    function toggleMenu() {
        hamburgerBtn.classList.toggle('active');
        sidebarMenu.classList.toggle('active');
        sidebarOverlay.classList.toggle('active');
    }
    
    function closeMenu() {
        hamburgerBtn.classList.remove('active');
        sidebarMenu.classList.remove('active');
        sidebarOverlay.classList.remove('active');
    }
    
    hamburgerBtn.addEventListener('click', toggleMenu);
    sidebarOverlay.addEventListener('click', closeMenu);
    
    // Close menu when clicking a link
    qAll('.sidebar-menu a, .sidebar-menu button').forEach(link => {
        link.addEventListener('click', closeMenu);
    });
}

// Initialize hamburger menu when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHamburgerMenu);
} else {
    initHamburgerMenu();
}
