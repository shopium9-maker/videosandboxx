/**
 * videoSandboxx - Premium Video Downloader Frontend
 * animation.js - Cyberpunk Particles Canvas & Glare Effects
 */

window.AnimationModule = {
  init() {
    this.setupParticleBackground();
    this.setupCardHoverEffects();
    this.setupPlaceholderTyping();
  },

  // Interactive High-Performance Particles Network Background
  setupParticleBackground() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationFrameId;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Particle Object Blueprint
    class Particle {
      constructor() {
        this.reset();
        // Stagger positions initially so they don't all start in corners
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2.5 + 0.8;
        this.speedX = Math.random() * 0.4 - 0.2;
        this.speedY = Math.random() * 0.4 - 0.2;
        // Cyberpunk palette gradients (cyan / violet)
        this.color = Math.random() > 0.5 ? 'rgba(0, 229, 255, 0.15)' : 'rgba(157, 78, 221, 0.15)';
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        // Reset if off-bounds
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
          this.reset();
        }
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
      }
    }

    // Spawn rate based on screen size
    const count = Math.min(60, Math.floor((canvas.width * canvas.height) / 22000));
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }

    // Animation Loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update and draw particles
      particles.forEach(p => {
        p.update();
        p.draw();
      });

      // Draw subtle connecting plexus lines if particles are close
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 110) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            
            // Fade-out opacity based on distance
            const opacity = (1 - (distance / 110)) * 0.05;
            ctx.strokeStyle = window.App.theme === 'dark' 
              ? `rgba(255, 255, 255, ${opacity})`
              : `rgba(0, 0, 0, ${opacity})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();
  },

  // Interactive Border Glare/Glow follows cursor
  setupCardHoverEffects() {
    const cards = document.querySelectorAll('.glow-card-interactive, .glass-interactive, .preview-card, .quality-card, .history-card');
    
    cards.forEach(card => {
      // Add custom class if not present
      card.classList.add('glow-card-interactive');

      const handleMouseMove = (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      };

      card.addEventListener('mousemove', handleMouseMove);
    });
  },

  // Rotating Typist effect for pasting search placeholder guides
  setupPlaceholderTyping() {
    const input = document.getElementById('video-url');
    if (!input) return;

    const urls = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://vimeo.com/76979871",
      "https://www.tiktok.com/@zachking/video/6768509375",
      "https://instagram.com/reel/C5_v316oG7r",
      "https://twitter.com/spacex/status/17859384593"
    ];

    let urlIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let currentText = "";
    let typingSpeed = 70;

    const type = () => {
      const fullText = urls[urlIndex];

      if (isDeleting) {
        currentText = fullText.substring(0, charIndex - 1);
        charIndex--;
        typingSpeed = 30;
      } else {
        currentText = fullText.substring(0, charIndex + 1);
        charIndex++;
        typingSpeed = 70;
      }

      input.setAttribute('placeholder', currentText);

      // Transition limits
      if (!isDeleting && currentText === fullText) {
        // Pause at completion
        typingSpeed = 2500;
        isDeleting = true;
      } else if (isDeleting && currentText === "") {
        isDeleting = false;
        urlIndex = (urlIndex + 1) % urls.length;
        typingSpeed = 500;
      }

      setTimeout(type, typingSpeed);
    };

    // Begin typing sequence
    setTimeout(type, 1000);
  }
};
