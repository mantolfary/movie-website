/**
 * Home Page Controller - TMDB live data integration & Swiper carousels
 */
import {
  TMDB_BACKDROP_BASE,
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  createMovieCard,
} from "./api.js";

const carouselInstances = new Map();

const DEFAULT_HERO_BACKDROPS = [
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=2000&q=85",
];

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function initHeroSwiper(movies = [], isInitial = false) {
  const heroContainer = document.querySelector("#hero-swiper");
  const heroWrapper = heroContainer?.querySelector(".swiper-wrapper");
  if (!heroContainer || !heroWrapper || typeof window.Swiper === "undefined") return;

  const backdropUrls = movies
    .filter((movie) => movie && movie.backdrop_path)
    .slice(0, 5)
    .map((movie) => `${TMDB_BACKDROP_BASE}${movie.backdrop_path}`);

  // If already running with defaults and API returned fewer than 2 backdrops, keep current swiper running
  if (!isInitial && backdropUrls.length < 2 && carouselInstances.has("hero")) {
    carouselInstances.get("hero").autoplay?.start();
    return;
  }

  const slides = backdropUrls.length >= 2 ? backdropUrls : DEFAULT_HERO_BACKDROPS;

  if (carouselInstances.has("hero")) {
    carouselInstances.get("hero").destroy(true, true);
    carouselInstances.delete("hero");
  }

  heroWrapper.innerHTML = slides
    .map(
      (url) =>
        `<div class="swiper-slide hero-slide" style="background-image: url('${url}');"></div>`
    )
    .join("");

  const heroSwiper = new window.Swiper(heroContainer, {
    effect: "slide",
    loop: true,
    grabCursor: true,
    speed: prefersReducedMotion ? 0 : 800,
    autoplay: {
      delay: 3500,
      disableOnInteraction: false,
      pauseOnMouseEnter: false,
    },
    pagination: {
      el: ".hero-pagination",
      clickable: true,
    },
    on: {
      autoplayStop(swiper) {
        if (!swiper.destroyed) {
          swiper.autoplay.start();
        }
      },
    },
  });

  heroSwiper.autoplay?.start();
  carouselInstances.set("hero", heroSwiper);
}

function initMovieCarousel(key, containerSelector, prevSelector, nextSelector) {
  const container = document.querySelector(containerSelector);
  if (!container || typeof window.Swiper === "undefined") return;

  if (carouselInstances.has(key)) {
    carouselInstances.get(key).destroy(true, true);
  }

  const swiper = new window.Swiper(container, {
    slidesPerView: 1,
    spaceBetween: 24,
    grabCursor: true,
    loop: true,
    speed: prefersReducedMotion ? 0 : 650,
    autoplay: {
      delay: key === "trending" ? 3500 : 4200,
      disableOnInteraction: false,
      pauseOnMouseEnter: false,
      stopOnLastSlide: false,
    },
    observer: true,
    observeParents: true,
    on: {
      autoplayStop(s) {
        if (!s.destroyed) {
          s.autoplay.start();
        }
      },
    },
    navigation: {
      nextEl: nextSelector,
      prevEl: prevSelector,
    },
    breakpoints: {
      768: {
        slidesPerView: 2,
      },
      992: {
        slidesPerView: 3,
      },
      1200: {
        slidesPerView: 4,
      },
    },
  });

  swiper.autoplay?.start();
  carouselInstances.set(key, swiper);
}

async function initHome() {
  const trendingGrid = document.querySelector("#trending-grid");
  const popularGrid = document.querySelector("#popular-grid");

  // Start hero swiping immediately before TMDB fetch finishes
  initHeroSwiper([], true);

  try {
    // Fetch live trending and popular movies from TMDB
    const [trending, popular] = await Promise.all([
      getTrendingMovies("week"),
      getPopularMovies(1),
    ]);

    initHeroSwiper(trending);

    if (trendingGrid) {
      trendingGrid.innerHTML = trending
        .slice(0, 12)
        .map((movie) => createMovieCard(movie, { wrapperClass: "swiper-slide" }))
        .join("");
      initMovieCarousel("trending", "#trending-swiper", "#trending-prev", "#trending-next");
    }

    if (popularGrid) {
      // If popular has items, display top rated / popular picks
      const popularPicks = popular.length > 0 ? popular : await getTopRatedMovies(1);
      popularGrid.innerHTML = popularPicks
        .slice(0, 12)
        .map((movie) => createMovieCard(movie, { wrapperClass: "swiper-slide" }))
        .join("");
      initMovieCarousel("popular", "#popular-swiper", "#popular-prev", "#popular-next");
    }
  } catch (err) {
    console.error("Failed to load home page movies:", err);
    document
      .querySelectorAll("#trending-grid, #popular-grid")
      .forEach((el) => {
        el.innerHTML =
          '<div class="swiper-slide w-100"><div class="api-error"><i class="bi bi-cloud-slash"></i><p>Movies are temporarily unavailable.</p></div></div>';
      });
  }
}

// Keep all Swiper autoplays running when returning to the tab
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    carouselInstances.forEach((swiper) => {
      swiper?.autoplay?.start();
    });
  }
});

// Initialize on load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHome);
} else {
  initHome();
}
