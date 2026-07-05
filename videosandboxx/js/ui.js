/**
 * videoSandboxx - Premium Video Downloader Frontend
 * ui.js - Global User Interface & Interaction Manager
 */

window.UIModule = {
  init() {
    this.setupNavbarScroll();
    this.setupMobileMenu();
    this.setupThemeToggle();
    this.setupRipples();
    this.highlightActiveNav();
  },

  // Scroll effect on Sticky Glass Navbar
  setupNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const handleScroll = () => {
      if (window.scrollY > 20) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Trigger once on load
  },

  // Mobile Slide Navigation Menu Drawer
  setupMobileMenu() {
    const mobileToggle = document.querySelector('.mobile-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (!mobileToggle || !navMenu) return;

    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      navMenu.classList.toggle('active');
      
      // Toggle menu button icon (menu to close)
      const icon = mobileToggle.querySelector('i');
      if (icon) {
        if (navMenu.classList.contains('active')) {
          icon.setAttribute('data-lucide', 'x');
        } else {
          icon.setAttribute('data-lucide', 'menu');
        }
        if (window.lucide) window.lucide.createIcons();
      }
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (navMenu.classList.contains('active') && !navMenu.contains(e.target) && e.target !== mobileToggle) {
        navMenu.classList.remove('active');
        const icon = mobileToggle.querySelector('i');
        if (icon) {
          icon.setAttribute('data-lucide', 'menu');
          if (window.lucide) window.lucide.createIcons();
        }
      }
    });
  },

  // Premium Theme Toggle Button
  setupThemeToggle() {
    const toggleBtns = document.querySelectorAll('.theme-toggle');
    
    toggleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const currentTheme = window.App.theme;
        const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        window.App.setTheme(targetTheme);
        
        // Dynamic rotate animations
        btn.animate([
          { transform: 'rotate(0deg) scale(1)' },
          { transform: 'rotate(180deg) scale(0.8)' },
          { transform: 'rotate(360deg) scale(1)' }
        ], {
          duration: 400,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
        });
      });
    });
  },

  // Fluid Liquid Button Ripples (GPU Accelerated)
  setupRipples() {
    document.addEventListener('click', (e) => {
      const button = e.target.closest('.btn-primary, .btn-secondary, .search-btn, .quality-download-btn');
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const ripple = document.createElement('span');
      ripple.classList.add('ripple-span');
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      // Set diameter size based on button dimensions
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;

      // Clear existing ripples
      const existingRipples = button.querySelectorAll('.ripple-span');
      existingRipples.forEach(r => r.remove());

      button.appendChild(ripple);

      ripple.addEventListener('animationend', () => {
        ripple.remove();
      });
    });
  },

  // Highlight Current Navigation Link
  highlightActiveNav() {
    const navLinks = document.querySelectorAll('.nav-link');
    const path = window.location.pathname;
    const page = path.split("/").pop();

    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      const normalizedHref = href === '/' ? '' : href.replace(/^\//, '').replace(/\/$/, '');
      const normalizedPage = page === '' ? '' : page.replace(/^\//, '').replace(/\/$/, '');

      if (normalizedPage === normalizedHref || (normalizedPage === '' && normalizedHref === '')) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }
};
