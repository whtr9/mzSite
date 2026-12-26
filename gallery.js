(function () {
    const galleryKey = document.body.dataset.gallery;
    const config = window.GALLERY_DATA && window.GALLERY_DATA[galleryKey];
    if (!config) return;

    const tierNav = document.getElementById('tier-nav');
    const palette = document.getElementById('gallery-palette');
    const stageImg = document.getElementById('stage-img');
    const stageSection = stageImg ? stageImg.closest('.gallery-stage') : null;
    const emptyNote = document.getElementById('empty-note');

    let activeFolder = null;
    let activeIndex = 0;
    let loadToken = 0;

    function buildUrl(folderPath, fileName) {
        return encodeURI(folderPath + '/' + fileName);
    }

    function getFolderFromHash() {
        const hash = window.location.hash.replace(/^#/, '');
        if (!hash) return config.folders[0] || null;
        return config.folders.find((f) => f.id === hash) || config.folders[0] || null;
    }

    function renderTierNav() {
        tierNav.innerHTML = '';
        config.folders.forEach((folder) => {
            const link = document.createElement('a');
            link.href = '#' + folder.id;
            link.className = 'tier-link';
            link.textContent = folder.label;
            link.dataset.folderId = folder.id;

            if (folder.files.length === 0) {
                link.classList.add('is-empty');
            }
            if (activeFolder && activeFolder.id === folder.id) {
                link.classList.add('is-active');
                link.setAttribute('aria-current', 'true');
            }

            link.addEventListener('click', (event) => {
                event.preventDefault();
                if (window.location.hash !== '#' + folder.id) {
                    window.location.hash = folder.id;
                } else {
                    selectFolder(folder);
                }
            });

            tierNav.appendChild(link);
        });
    }

    function updateTierNavActive() {
        const links = tierNav.querySelectorAll('.tier-link');
        links.forEach((link) => {
            const isCurrent = activeFolder && link.dataset.folderId === activeFolder.id;
            link.classList.toggle('is-active', isCurrent);
            if (isCurrent) {
                link.setAttribute('aria-current', 'true');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function selectPhoto(index, options) {
        if (!activeFolder || activeFolder.files.length === 0) return;
        const count = activeFolder.files.length;
        const nextIndex = ((index % count) + count) % count;
        activeIndex = nextIndex;

        const fileName = activeFolder.files[nextIndex];
        const fullSrc = buildUrl(activeFolder.basePath, fileName);

        const buttons = palette.querySelectorAll('.thumb-btn');
        buttons.forEach((btn, i) => {
            const isActive = i === nextIndex;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            if (isActive && options && options.scrollThumb) {
                btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });

        const token = ++loadToken;
        stageImg.classList.remove('is-visible');

        const loader = new Image();
        loader.decoding = 'async';
        loader.onload = () => {
            if (token !== loadToken) return;
            stageImg.src = fullSrc;
            stageImg.alt = activeFolder.label + ' photo ' + (nextIndex + 1);
            requestAnimationFrame(() => {
                if (token === loadToken) {
                    stageImg.classList.add('is-visible');
                }
            });
        };
        loader.onerror = () => {
            if (token !== loadToken) return;
            stageImg.removeAttribute('src');
            stageImg.alt = '';
        };
        loader.src = fullSrc;
    }

    function selectFolder(folder) {
        if (!folder) return;
        activeFolder = folder;
        activeIndex = 0;
        updateTierNavActive();

        palette.innerHTML = '';

        if (folder.files.length === 0) {
            loadToken++;
            stageImg.classList.remove('is-visible');
            stageImg.hidden = true;
            stageImg.removeAttribute('src');
            emptyNote.textContent = config.emptyMessage;
            emptyNote.hidden = false;
            return;
        }

        stageImg.hidden = false;
        emptyNote.hidden = true;

        folder.files.forEach((fileName, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'thumb-btn';
            btn.setAttribute('role', 'listitem');
            btn.setAttribute('aria-label', folder.label + ' photo ' + (index + 1));
            btn.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');

            const img = document.createElement('img');
            img.className = 'thumb-img';
            img.alt = '';
            img.loading = 'lazy';
            img.decoding = 'async';

            const fullSrc = buildUrl(folder.basePath, fileName);
            const thumbSrc = folder.thumbPath ? buildUrl(folder.thumbPath, fileName) : fullSrc;
            img.src = thumbSrc;
            img.onerror = () => {
                if (img.src !== fullSrc) {
                    img.onerror = null;
                    img.src = fullSrc;
                }
            };

            btn.appendChild(img);
            btn.addEventListener('click', () => {
                selectPhoto(index, { scrollThumb: true });
            });

            palette.appendChild(btn);
        });

        selectPhoto(0, { scrollThumb: false });
    }

    document.addEventListener('keydown', (event) => {
        if (!activeFolder || activeFolder.files.length <= 1) return;
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            selectPhoto(activeIndex + 1, { scrollThumb: true });
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            selectPhoto(activeIndex - 1, { scrollThumb: true });
        }
    });

    if (stageSection) {
        let touchStartX = 0;
        let touchStartY = 0;

        stageSection.addEventListener(
            'touchstart',
            (event) => {
                if (event.touches.length !== 1) return;
                touchStartX = event.touches[0].clientX;
                touchStartY = event.touches[0].clientY;
            },
            { passive: true }
        );

        stageSection.addEventListener(
            'touchend',
            (event) => {
                if (!activeFolder || activeFolder.files.length <= 1) return;
                if (event.changedTouches.length !== 1) return;
                const dx = event.changedTouches[0].clientX - touchStartX;
                const dy = event.changedTouches[0].clientY - touchStartY;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                    selectPhoto(dx < 0 ? activeIndex + 1 : activeIndex - 1, { scrollThumb: true });
                }
            },
            { passive: true }
        );
    }

    window.addEventListener('hashchange', () => {
        const nextFolder = getFolderFromHash();
        if (nextFolder && (!activeFolder || nextFolder.id !== activeFolder.id)) {
            selectFolder(nextFolder);
        }
    });

    activeFolder = getFolderFromHash();
    renderTierNav();
    selectFolder(activeFolder);
})();
