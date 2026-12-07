let savedTheme;
try {
    savedTheme = localStorage.getItem("theme");
} catch {}
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

document.documentElement.dataset.theme = initialTheme;

const nigeriaDate = new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos",
    month: "numeric",
    day: "numeric"
}).formatToParts(new Date());
const isNigeriaBirthday = nigeriaDate.find(part => part.type === "month").value === "10"
    && nigeriaDate.find(part => part.type === "day").value === "23";
document.documentElement.dataset.birthdayActive = String(isNigeriaBirthday);

const siteHeader = document.querySelector(".header-shell");
const birthdayCarousel = document.querySelector(".birthday-carousel");
const track = document.querySelector("[data-birthday-carousel-track]");

if (siteHeader && birthdayCarousel) {
    const siteChrome = document.createElement("div");
    siteChrome.className = "site-chrome";
    siteHeader.before(siteChrome);
    siteChrome.append(siteHeader, birthdayCarousel);
}

if (isNigeriaBirthday && track) {
    const messageWidth = track.firstElementChild.getBoundingClientRect().width || 240;
    const carouselDuration = 30000;
    const carouselStartKey = "birthday-carousel-start-time";
    let carouselStartTime;

    try {
        carouselStartTime = Number(sessionStorage.getItem(carouselStartKey));
        if (!Number.isFinite(carouselStartTime) || carouselStartTime <= 0) {
            carouselStartTime = Date.now();
            sessionStorage.setItem(carouselStartKey, String(carouselStartTime));
        }
    } catch {
        carouselStartTime = Date.now();
    }

    const createMessage = () => {
        const message = document.createElement("span");
        message.className = "birthday-carousel-message";
        message.textContent = "HAPPY BIRTHDAY ADEJUMOBI";
        return message;
    };

    const fillTrack = () => {
        const messagesPerLoop = Math.ceil(window.innerWidth / messageWidth) + 1;
        track.replaceChildren(...Array.from({ length: messagesPerLoop * 2 }, createMessage));
        track.classList.add("is-moving");
        const elapsed = (Date.now() - carouselStartTime) % carouselDuration;
        track.style.animationDelay = `-${elapsed / 1000}s`;
    };

    fillTrack();
    window.addEventListener("resize", fillTrack);
}

document.querySelectorAll(".menu-toggle").forEach(menuToggle => {
    const navigation = menuToggle.closest(".header-limit");

    menuToggle.addEventListener("click", () => {
        const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isExpanded));
        menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
        navigation.classList.toggle("menu-open", !isExpanded);
    });
});

document.querySelectorAll(".nav-dropdown details").forEach(dropdown => {
    const item = dropdown.closest(".nav-dropdown");
    const summary = dropdown.querySelector("summary");

    item.addEventListener("mouseenter", () => {
        if (window.matchMedia("(min-width: 1025px)").matches) {
            document.querySelectorAll(".nav-dropdown details[open]").forEach(openDropdown => {
                if (openDropdown !== dropdown) openDropdown.removeAttribute("open");
            });
            dropdown.setAttribute("open", "");
        }
    });

    summary.addEventListener("click", event => {
        if (window.matchMedia("(min-width: 1025px)").matches) {
            event.preventDefault();
            dropdown.setAttribute("open", "");
        }
    });

    item.addEventListener("mouseleave", () => {
        if (window.matchMedia("(min-width: 1025px)").matches) {
            dropdown.removeAttribute("open");
        }
    });
});

const themeToggle = document.querySelector("[data-theme-toggle]");

if (themeToggle) {
    const updateThemeLabel = () => {
        const isDark = document.documentElement.dataset.theme === "dark";
        themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
        themeToggle.setAttribute("title", `Switch to ${isDark ? "light" : "dark"} mode`);
    };

    updateThemeLabel();

    themeToggle.addEventListener("click", () => {
        const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = nextTheme;
        try {
            localStorage.setItem("theme", nextTheme);
        } catch {}
        updateThemeLabel();
    });
}

const copyButton = document.querySelector(".copy-button");

if (copyButton) {
    const accountNumber = "0177350051";
    const originalLabel = copyButton.textContent;

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(accountNumber);
            copyButton.textContent = "Copied";
            copyButton.disabled = true;
            setTimeout(() => {
                copyButton.textContent = originalLabel;
                copyButton.disabled = false;
            }, 1200);
        } catch {
            copyButton.textContent = "Failed";
            setTimeout(() => {
                copyButton.textContent = originalLabel;
            }, 1200);
        }
    });
}

async function loadMediumArticles() {
    const container = document.querySelector("[data-medium-articles]");
    if (!container) return;

    // Served by the Cloudflare Pages Function in functions/api/medium-stories.js.
    const storiesUrl = "/api/medium-stories";

    const fallbackImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%23e9e6df'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%235f5a53' font-family='sans-serif' font-size='28'%3EMedium article%3C/text%3E%3C/svg%3E";

    const createArticleCard = item => {
        let articleUrl;
        try {
            articleUrl = new URL(item.link);
        } catch {
            return null;
        }
        if (articleUrl.protocol !== "https:" || !/(^|\.)medium\.com$/i.test(articleUrl.hostname)) return null;

        const snippet = String(item.description || "").replace(/\s+/g, " ").trim();
        const article = document.createElement("article");
        article.className = "article-card";

        const imageLink = document.createElement("a");
        imageLink.className = "article-card-image-link";
        imageLink.href = articleUrl.href;
        imageLink.target = "_blank";
        imageLink.rel = "noopener noreferrer";

        const image = document.createElement("img");
        image.className = "article-card-image";
        const feedImage = item.image;
        if (!feedImage) {
            image.src = fallbackImage;
        } else {
            try {
                const imageUrl = new URL(feedImage, articleUrl);
                image.src = imageUrl.protocol === "https:" ? imageUrl.href : fallbackImage;
            } catch {
                image.src = fallbackImage;
            }
        }
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => {
            image.src = fallbackImage;
        }, { once: true });
        imageLink.append(image);

        const details = document.createElement("div");
        details.className = "article-card-details";

        const publishedAt = new Date(item.pubDate);
        const date = document.createElement("time");
        date.className = "article-card-date";
        if (!Number.isNaN(publishedAt.valueOf())) {
            date.dateTime = publishedAt.toISOString();
            date.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(publishedAt);
        }

        const title = document.createElement("h2");
        const titleLink = document.createElement("a");
        titleLink.href = articleUrl.href;
        titleLink.target = "_blank";
        titleLink.rel = "noopener noreferrer";
        titleLink.textContent = item.title || "Untitled story";
        title.append(titleLink);

        const excerpt = document.createElement("p");
        excerpt.className = "article-card-excerpt";
        excerpt.textContent = snippet.length > 140 ? `${snippet.slice(0, 137).trimEnd()}...` : snippet;

        details.append(date, title, excerpt);
        article.append(imageLink, details);
        return article;
    };

    try {
        const response = await fetch(storiesUrl, { cache: "no-cache" });
        if (!response.ok) throw new Error("The Medium stories file could not be loaded.");

        const feed = await response.json();
        if (feed.status !== "ok" || !Array.isArray(feed.items)) {
            throw new Error("The Medium stories file has an invalid format.");
        }

        const articleLimit = Number.parseInt(container.dataset.limit, 10);
        const items = Number.isInteger(articleLimit) && articleLimit > 0
            ? feed.items.slice(0, articleLimit)
            : feed.items;
        const cards = items.map(createArticleCard).filter(Boolean);
        container.setAttribute("aria-busy", "false");
        if (!cards.length) {
            container.innerHTML = '<p class="articles-message">No stories are available right now.</p>';
            return;
        }
        container.replaceChildren(...cards);
    } catch (error) {
        console.error("Unable to load Medium stories.", error);
        container.setAttribute("aria-busy", "false");
        const message = document.createElement("p");
        message.className = "articles-message";
        message.append("Unable to load stories. Visit ");

        const mediumLink = document.createElement("a");
        mediumLink.href = "https://medium.com/@adejumobiagunloye";
        mediumLink.target = "_blank";
        mediumLink.rel = "noopener noreferrer";
        mediumLink.textContent = "Adejumobi on Medium";
        message.append(mediumLink, " to read the stories.");
        container.replaceChildren(message);
    }
}
loadMediumArticles();

async function loadYoutubeVideos() {
    const container = document.querySelector("[data-youtube-videos]");
    if (!container) return;

    try {
        const response = await fetch("/api/youtube-videos", { cache: "no-cache" });
        if (!response.ok) throw new Error("The YouTube videos feed could not be loaded.");

        const feed = await response.json();
        if (feed.status !== "ok" || !Array.isArray(feed.items)) {
            throw new Error("The YouTube videos feed returned an invalid response.");
        }

        const cards = feed.items.slice(0, 3).map(item => {
            const videoId = String(item.id || "");
            const title = String(item.title || "").trim();
            if (!/^[\w-]{11}$/.test(videoId) || !title) return null;

            const card = document.createElement("a");
            card.className = "video-card";
            card.href = `https://www.youtube.com/watch?v=${videoId}`;
            card.target = "_blank";
            card.rel = "noopener noreferrer";

            const thumbnail = document.createElement("img");
            thumbnail.className = "video-card-thumbnail";
            thumbnail.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            thumbnail.alt = "";
            thumbnail.loading = "lazy";

            const titleElement = document.createElement("span");
            titleElement.textContent = title;
            card.append(thumbnail, titleElement);
            return card;
        }).filter(Boolean);

        container.setAttribute("aria-busy", "false");
        if (!cards.length) {
            const message = document.createElement("p");
            message.className = "articles-message";
            message.textContent = "No videos are available right now.";
            container.replaceChildren(message);
            return;
        }

        container.replaceChildren(...cards);
    } catch (error) {
        console.error("Unable to load YouTube videos.", error);
        container.setAttribute("aria-busy", "false");
        const message = document.createElement("p");
        message.className = "articles-message";
        message.textContent = "Unable to load videos right now. Visit the YouTube channel below.";
        container.replaceChildren(message);
    }
}
loadYoutubeVideos();

async function loadSubstackArticles() {
    const container = document.querySelector("[data-articles]");
    if (!container) return;

    const archiveUrl = "/api/substack-articles";

    const fallbackImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%23e9e6df'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%235f5a53' font-family='sans-serif' font-size='28'%3ESubstack article%3C/text%3E%3C/svg%3E";

    const createArticleCard = item => {
        let articleUrl;
        try {
            articleUrl = new URL(item.canonical_url);
        } catch {
            return null;
        }
        if (articleUrl.protocol !== "https:") return null;

        const snippet = (item.description || item.truncated_body_text || "").replace(/\s+/g, " ").trim();
        const article = document.createElement("article");
        article.className = "article-card";

        const imageLink = document.createElement("a");
        imageLink.className = "article-card-image-link";
        imageLink.href = articleUrl.href;
        imageLink.target = "_blank";
        imageLink.rel = "noopener noreferrer";
        const image = document.createElement("img");
        image.className = "article-card-image";
        image.className = "article-card-image";
        image.src = item.cover_image || fallbackImage;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => {
            image.src = fallbackImage;
        }, { once: true });
        imageLink.append(image);

        const details = document.createElement("div");
        details.className = "article-card-details";

        const publishedAt = new Date(item.post_date);
        const date = document.createElement("time");
        date.className = "article-card-date";
        if (!Number.isNaN(publishedAt.valueOf())) {
            date.dateTime = publishedAt.toISOString();
            date.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(publishedAt);
        }

        const title = document.createElement("h2");
        const titleLink = document.createElement("a");
        titleLink.href = articleUrl.href;
        titleLink.target = "_blank";
        titleLink.rel = "noopener noreferrer";
        titleLink.textContent = item.title || "Untitled article";
        title.append(titleLink);

        const excerpt = document.createElement("p");
        excerpt.className = "article-card-excerpt";
        excerpt.textContent = snippet.length > 140 ? `${snippet.slice(0, 137).trimEnd()}...` : snippet;

        details.append(date, title, excerpt);
        article.append(imageLink, details);
        return article;
    };

    try {
        const response = await fetch(archiveUrl, { cache: "no-cache" });
        if (!response.ok) throw new Error("The article feed could not be reached.");

        const feed = await response.json();
        if (feed.status !== "ok" || !Array.isArray(feed.items)) {
            throw new Error("The article feed returned an invalid response.");
        }

        const articleLimit = Number.parseInt(container.dataset.limit, 10);
        const items = Number.isInteger(articleLimit) && articleLimit > 0
            ? feed.items.slice(0, articleLimit)
            : feed.items;
        const cards = items.map(createArticleCard).filter(Boolean);
        container.setAttribute("aria-busy", "false");
        if (!cards.length) {
            container.innerHTML = '<p class="articles-message">No articles are available right now.</p>';
            return;
        }
        container.replaceChildren(...cards);
    } catch (error) {
        console.error("Unable to load Substack articles.", error);
        container.setAttribute("aria-busy", "false");
        const message = document.createElement("p");
        message.className = "articles-message";
        message.append("Unable to load articles. Visit ");

        const substackLink = document.createElement("a");
        substackLink.href = "https://adejumobiagunloye.substack.com/";
        substackLink.target = "_blank";
        substackLink.rel = "noopener noreferrer";
        substackLink.textContent = "Speaking of SDG4 on Substack";
        message.append(substackLink, " to read more articles.");
        container.replaceChildren(message);
    }
}
loadSubstackArticles();

async function loadlinks() {
    const response = await fetch("svg.json");
    const items = await response.json();

    const markup = items.map(item => `
        <div class="svg">
            <a href="${item.href}" aria-label="${item["aria-label"]}" target="_blank" rel="noopener noreferrer">
                ${item.svg}
            </a>
        </div>
    `).join("");

    document.querySelectorAll(".social-media_links").forEach(container => {
        container.innerHTML = markup;
    });
}
loadlinks();

const fireworksCanvas = document.querySelector("[data-fireworks-canvas]");
const fireworksStatus = document.querySelector("[data-fireworks-status]");

if (isNigeriaBirthday && fireworksCanvas && fireworksStatus) {
    const context = fireworksCanvas.getContext("2d");
    const particles = [];
    let animationFrame;
    let lastFrameTime = 0;
    let lastPointerBurstTime = 0;

    const resizeCanvas = () => {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        fireworksCanvas.width = Math.floor(window.innerWidth * pixelRatio);
        fireworksCanvas.height = Math.floor(window.innerHeight * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const createBurst = (x, y) => {
        const burstHues = [42, 52, 185, 195, 330, 280];
        const hue = burstHues[Math.floor(Math.random() * burstHues.length)];
        const particleCount = 64;

        for (let index = 0; index < particleCount; index += 1) {
            const angle = (Math.PI * 2 * index) / particleCount + Math.random() * 0.1;
            const speed = 1.6 + Math.random() * 4.7;
            particles.push({
                x,
                y,
                previousX: x,
                previousY: y,
                velocityX: Math.cos(angle) * speed,
                velocityY: Math.sin(angle) * speed,
                life: 65 + Math.random() * 45,
                hue: (hue + Math.random() * 28 - 14 + 360) % 360,
                size: 1.7 + Math.random() * 2.4
            });
        }
    };

    const launchAt = (x, y) => {
        createBurst(x, y);
        if (!animationFrame) {
            lastFrameTime = 0;
            animationFrame = window.requestAnimationFrame(animateFireworks);
        }
    };

    const animateFireworks = (time) => {
        if (!context) return;

        const width = window.innerWidth;
        const height = window.innerHeight;
        const delta = Math.min((time - (lastFrameTime || time)) / 16.67, 2);
        lastFrameTime = time;

        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = "lighter";

        for (let index = particles.length - 1; index >= 0; index -= 1) {
            const particle = particles[index];
            particle.previousX = particle.x;
            particle.previousY = particle.y;
            particle.x += particle.velocityX * delta;
            particle.y += particle.velocityY * delta;
            particle.velocityX *= 0.985;
            particle.velocityY = particle.velocityY * 0.985 + 0.035 * delta;
            particle.life -= delta;

            if (particle.life <= 0) {
                particles.splice(index, 1);
                continue;
            }

            context.beginPath();
            context.globalAlpha = Math.min(particle.life / 28, 1);
            context.strokeStyle = `hsl(${particle.hue}, 100%, 72%)`;
            context.lineWidth = particle.size;
            context.lineCap = "round";
            context.moveTo(particle.previousX, particle.previousY);
            context.lineTo(particle.x, particle.y);
            context.stroke();
        }

        context.globalAlpha = 1;
        context.globalCompositeOperation = "source-over";
        animationFrame = particles.length ? window.requestAnimationFrame(animateFireworks) : null;
    };

    const launchRandomBurst = () => {
        launchAt(
            window.innerWidth * (0.12 + Math.random() * 0.76),
            window.innerHeight * (0.16 + Math.random() * 0.42)
        );
    };

    resizeCanvas();
    fireworksStatus.hidden = false;
    launchRandomBurst();
    launchRandomBurst();
    const automaticShow = window.setInterval(launchRandomBurst, 520);
    window.setTimeout(() => {
        window.clearInterval(automaticShow);
    }, 5000);

    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        if (event.timeStamp - lastPointerBurstTime < 32) return;

        lastPointerBurstTime = event.timeStamp;
        launchAt(event.clientX, event.clientY);
    });
    window.addEventListener("pointerdown", event => {
        launchAt(event.clientX, event.clientY);
    });
}