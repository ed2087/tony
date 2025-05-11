console.log("nav.js loaded");

// Mobile navigation toggle
const mobileToggle = document.querySelector('.nav-mobile-toggle');
const mobileNav = document.querySelector('.nav-mobile');

mobileToggle.addEventListener('click', () => {
    mobileNav.classList.toggle('active');
});

// Close mobile nav when clicking a link
const mobileLinks = document.querySelectorAll('.nav-mobile-link');
mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
        mobileNav.classList.remove('active');
    });
});

// Sticky CTA behavior
const stickyCTA = document.querySelector('.sticky-cta');

if (stickyCTA) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 500) {
            stickyCTA.classList.add('visible');
        } else {
            stickyCTA.classList.remove('visible');
        }
    });
}

// Simple tab functionality
const tabs = document.querySelectorAll('.tab');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        // In a full implementation, this would load different content
    });
});
