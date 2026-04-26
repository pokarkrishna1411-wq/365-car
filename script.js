document.addEventListener('DOMContentLoaded', () => {

    // ===== Apply Dynamic Configuration =====
    function applyConfig() {
        const conf = window.AppConfig;
        if (!conf) return;

        // Apply Text
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el && text) el.innerHTML = text; // innerHTML for <span> text-accent
        };

        setText('siteTitleTag', conf.siteTitle);
        setText('heroTitleDisplay', conf.heroTitle);
        setText('heroSubtitleDisplay', conf.heroSubtitle);
        
        let primaryPrice = '2999';
        if (conf.specialServices && conf.specialServices.length > 0) {
            primaryPrice = conf.specialServices[0].newPrice || '2,999';
        } else if (conf.offerNewPrice) {
            primaryPrice = conf.offerNewPrice;
        }
        setText('modalPriceAccent', '₹' + primaryPrice);
        
        setText('contactPhone1Display', conf.contactPhone1);
        setText('contactPhone2Display', conf.contactPhone2);
        setText('contactPhone3Display', conf.contactPhone3);
        
        // Update hrefs for phones
        ['contactPhone1Display', 'contactPhone2Display', 'contactPhone3Display'].forEach((id, i) => {
            const el = document.getElementById(id);
            const val = [conf.contactPhone1, conf.contactPhone2, conf.contactPhone3][i];
            if (el && val) el.href = "tel:" + val.replace(/\s+/g, '');
        });
        
        // Update modal success call btn
        const successCallBtn = document.getElementById('successCallBtn');
        if(successCallBtn && conf.contactPhone1) {
            successCallBtn.href = "tel:" + conf.contactPhone1.replace(/\s+/g, '');
        }

        setText('contactAddress1Display', conf.contactAddress1);
        setText('contactAddress2Display', conf.contactAddress2);

        // Apply Images
        if (conf.logoUrl) {
            document.querySelectorAll('.dynamic-logo').forEach(img => {
                img.src = conf.logoUrl;
            });
        }
        if (conf.heroImageUrl) {
            const heroImg = document.getElementById('heroImageDisplay');
            if(heroImg) heroImg.src = conf.heroImageUrl;
        }

        // Apply CSS Theme Accent Color
        if (conf.themeAccent) {
            document.documentElement.style.setProperty('--accent', conf.themeAccent);
        }
        
        // Dynamic Service Packages
        const wrapper = document.getElementById('dynamicOffersWrapper');
        if (wrapper) {
            wrapper.innerHTML = '';
            
            let servicesToRender = conf.specialServices || [];
            
            // Legacy Migration Fallback to keep existing design alive until configured
            if (servicesToRender.length === 0 && conf.offerDescription) {
                 servicesToRender.push({
                     title: 'Complete Service Package',
                     oldPrice: conf.offerOldPrice,
                     newPrice: conf.offerNewPrice,
                     desc: conf.offerDescription,
                     items: (conf.offerItems || []).join(', ')
                 });
            }
            
            servicesToRender.forEach(srv => {
                const srvDiv = document.createElement('div');
                srvDiv.className = 'offer-card';
                
                const incHtml = (srv.items ? srv.items.split(',') : [])
                    .map(item => item.trim())
                    .filter(item => item !== '')
                    .map(item => `<div class="include-item"><i class="fa-solid fa-check"></i> ${item}</div>`)
                    .join('');

                srvDiv.innerHTML = `
                    <div class="offer-ribbon">Special Offer</div>
                    <div class="offer-content">
                        <h2>${srv.title || 'Service Package'}</h2>
                        <p class="offer-desc">${srv.desc || ''}</p>
                        <div class="price-block">
                            <div class="price-old">
                                <span class="price-strike">₹${srv.oldPrice || '0'}</span>
                            </div>
                            <div class="price-new">
                                <span class="price-label">Only</span>
                                <span class="price-amount">₹<span class="anim-price">${srv.newPrice || '0'}</span><span class="price-dash">/-</span></span>
                            </div>
                        </div>
                        <div class="offer-includes">
                            ${incHtml}
                        </div>
                        <button class="btn btn-primary btn-full open-modal-btn" data-modal="contactModal">
                            <i class="fa-solid fa-paper-plane"></i> Claim This Offer
                        </button>
                    </div>
                `;
                wrapper.appendChild(srvDiv);
            });
            
            // Re-bind modal buttons generated dynamically
            document.querySelectorAll('.open-modal-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const modalId = btn.getAttribute('data-modal');
                    const modal = document.getElementById(modalId);
                    if (modal) {
                        modal.classList.add('active');
                        document.body.style.overflow = 'hidden';
                    }
                });
            });

            // Re-inject price animation to correct target
            document.querySelectorAll('.price-amount').forEach(priceAmount => {
                const span = priceAmount.querySelector('.anim-price');
                if (span) {
                    const numericValue = parseInt(span.innerText.replace(/,/g, '')) || 0;
                    const priceObserver = new IntersectionObserver((entries) => {
                        entries.forEach(entry => {
                            if (entry.isIntersecting) {
                                animatePrice(span, numericValue);
                                priceObserver.unobserve(entry.target);
                            }
                        });
                    }, { threshold: 0.5 });
                    priceObserver.observe(priceAmount);
                }
            });
        }
    }
    
    // Call it immediately
    applyConfig();


    // ===== Modal Logic =====
    const contactModal = document.getElementById('contactModal');
    const modalClose = document.getElementById('modalClose');
    const contactForm = document.getElementById('contactForm');
    const formSuccess = document.getElementById('formSuccess');
    const submitBtn = document.getElementById('submitBtn');

    // Open Modal
    document.querySelectorAll('.open-modal-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            contactModal.classList.add('active');
            document.body.style.overflow = 'hidden';
            
            // Check if this is a service enquiry
            const serviceName = btn.getAttribute('data-service');
            const modalBadge = document.querySelector('.modal-badge');
            const messageField = document.getElementById('customerMessage');
            
            if (serviceName) {
                // Service enquiry mode
                if (modalBadge) {
                    modalBadge.textContent = 'Service Enquiry';
                    modalBadge.classList.add('modal-service-badge');
                }
                if (messageField) {
                    messageField.value = `Enquiry for: ${serviceName}`;
                }
            } else {
                // Regular offer claim
                if (modalBadge) {
                    modalBadge.textContent = 'Special Offer';
                    modalBadge.classList.remove('modal-service-badge');
                }
                if (messageField) {
                    messageField.value = '';
                }
            }
        });
    });

    // Close Modal
    function closeModal() {
        contactModal.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => {
            // reset form after transition
            if(contactForm) contactForm.style.display = 'block';
            if(formSuccess) formSuccess.style.display = 'none';
            if(contactForm) contactForm.reset();
        }, 400);
    }

    if(modalClose) modalClose.addEventListener('click', closeModal);
    
    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === contactModal) closeModal();
    });

    // Form Submission
    if(contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const btnOriginalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
            submitBtn.disabled = true;

            const formData = {
                name: document.getElementById('customerName').value,
                phone: document.getElementById('customerPhone').value,
                car: document.getElementById('customerCar').value,
                message: document.getElementById('customerMessage').value,
                date: new Date().toISOString()
            };

            const conf = window.AppConfig;
            
            // 1. PRIMARY: Submit to the centralized server API (works across all devices)
            let serverSaved = false;
            try {
                const apiRes = await fetch('/api/leads', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });
                if (apiRes.ok) {
                    serverSaved = true;
                    console.log('Lead saved to server successfully.');
                }
            } catch (err) {
                console.warn('Server API unavailable, falling back to localStorage:', err);
            }

            // 2. FALLBACK: Save to localStorage if server is unreachable
            if (!serverSaved) {
                let localLeads = [];
                try {
                    localLeads = JSON.parse(localStorage.getItem('365Cars_LocalLeads') || '[]');
                } catch(e) {}
                localLeads.push(formData);
                localStorage.setItem('365Cars_LocalLeads', JSON.stringify(localLeads));
            }

            // 3. OPTIONAL: Also submit to Google Sheet if configured
            if (conf && conf.googleSheetAppUrl && conf.googleSheetAppUrl.includes('script.google.com')) {
                try {
                    await fetch(conf.googleSheetAppUrl, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(formData)
                    });
                } catch (err) {
                    console.error('Error submitting to Google Sheets:', err);
                }
            }

            // Show Success UI
            contactForm.style.display = 'none';
            formSuccess.style.display = 'block';
            submitBtn.innerHTML = btnOriginalText;
            submitBtn.disabled = false;
        });
    }

    // ===== Mobile Menu Toggle =====
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            navLinks.classList.toggle('active');
        });

        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                menuToggle.classList.remove('active');
                navLinks.classList.remove('active');
            });
        });
    }

    // ===== Sticky Navbar =====
    const navbar = document.getElementById('navbar');

    const handleScroll = () => {
        if (window.scrollY > 60) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // ===== Scroll Reveal Animations =====
    const revealElements = document.querySelectorAll(
        '.offer-card, .service-group, .enquiry-card, .brand-logo-card, .facility-card, .section-header, .footer-info, .footer-contact-block, .footer-hours'
    );

    revealElements.forEach(el => el.classList.add('reveal'));

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const siblings = entry.target.parentElement.querySelectorAll('.reveal');
                const idx = Array.from(siblings).indexOf(entry.target);
                const delay = idx * 80;

                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, delay);

                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // ===== Smooth Anchor Scrolling =====
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                const navHeight = navbar ? navbar.offsetHeight : 0;
                const targetPos = target.getBoundingClientRect().top + window.scrollY - navHeight;
                window.scrollTo({
                    top: targetPos,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ===== Animate Price on Scroll =====
    function animatePrice(element, target) {
        if(!element) return;
        let current = 0;
        const duration = 1200;
        const start = performance.now();

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - progress) * (1 - progress);
            current = Math.floor(eased * target);

            element.innerHTML = current.toLocaleString('en-IN');

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }
});
