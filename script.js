const VALID_SECTIONS = ['home', 'about', 'services', 'why-choose-us', 'contact'];
const VALID_SERVICES = ['accounting', 'dispatch', 'payroll'];

const SERVICE_VALUE_MAP = {
  accounting: 'Accounting',
  dispatch: 'Truck Dispatch',
  payroll: 'Payroll',
};

const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const sectionViews = document.querySelectorAll('[data-section-view]');
const navButtons = document.querySelectorAll('[data-nav-target]');
const serviceTabs = document.querySelectorAll('[data-service-tab]');
const servicePanels = document.querySelectorAll('[data-service-panel]');
const serviceJumpButtons = document.querySelectorAll('[data-jump-service]');
const inquireServiceButtons = document.querySelectorAll('[data-inquire-service]');

const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileMenu = document.getElementById('mobile-navigation');
const menuIconOpen = document.getElementById('menu-icon-open');
const menuIconClose = document.getElementById('menu-icon-close');

const copyPhoneBtn = document.getElementById('copy-phone-btn');
const copyPhoneLabel = document.getElementById('copy-phone-label');
const copyEmailBtn = document.getElementById('copy-email-btn');
const copyEmailLabel = document.getElementById('copy-email-label');

const contactForm = document.getElementById('contact-form');
const contactConfirmation = document.getElementById('contact-confirmation');
const resetInquiryBtn = document.getElementById('reset-inquiry-btn');
const nameInput = document.getElementById('contact-name');
const emailInput = document.getElementById('contact-email');
const serviceSelect = document.getElementById('contact-service');
const messageInput = document.getElementById('contact-message');

const nameError = document.getElementById('contact-name-error');
const emailError = document.getElementById('contact-email-error');
const messageError = document.getElementById('contact-message-error');

const confirmName = document.getElementById('confirm-name');
const confirmService = document.getElementById('confirm-service');
const confirmEmail = document.getElementById('confirm-email');
const confirmMessage = document.getElementById('confirm-message');

const footerYear = document.getElementById('footer-year');

let copyTimerId = null;
let copyPhoneTimerId = null;
let currentSectionId = 'home';
let currentServiceId = 'accounting';
let sectionTransitionTimer = null;
let serviceTransitionTimer = null;
let parallaxRafId = null;
const parallaxState = new WeakMap();
const PARALLAX_DAMPING = 0.05;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function stepParallaxValue(el, targetOffset) {
  const prev = parallaxState.has(el) ? parallaxState.get(el) : targetOffset;
  const next = prev + (targetOffset - prev) * PARALLAX_DAMPING;
  const settled = Math.abs(targetOffset - next) < 0.05;
  const finalValue = settled ? targetOffset : next;
  parallaxState.set(el, finalValue);
  return { value: finalValue, settled };
}

function updateParallax() {
  parallaxRafId = null;

  const activeSection = Array.from(sectionViews).find((view) => !view.hasAttribute('hidden'));
  if (!activeSection) return;

  const bgLayers = activeSection.querySelectorAll('[data-parallax-speed]');
  const mediaLayers = activeSection.querySelectorAll('[data-parallax-media]');
  const fgLayers = activeSection.querySelectorAll('[data-parallax-foreground]');

  if (prefersReducedMotion()) {
    bgLayers.forEach((el) => {
      el.style.transform = '';
    });
    mediaLayers.forEach((el) => {
      el.style.transform = '';
    });
    fgLayers.forEach((el) => {
      el.style.transform = '';
    });
    return;
  }

  const scrollY = window.scrollY || window.pageYOffset || 0;
  const viewportHeight = window.innerHeight || 800;
  const isDesktop = window.innerWidth >= 768;
  let needsAnotherFrame = false;

  bgLayers.forEach((layer) => {
    const speed = (Number(layer.getAttribute('data-parallax-speed')) || 0.34) * 0.72;
    const target = clamp(scrollY * speed, -100, 100);
    const { value, settled } = stepParallaxValue(layer, target);
    layer.style.transform = `translate3d(0, ${value.toFixed(2)}px, 0)`;
    if (!settled) needsAnotherFrame = true;
  });

  mediaLayers.forEach((img) => {
    const parent = img.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const speed = (Number(img.getAttribute('data-parallax-media')) || 0.15) * 0.75;
    const centerDelta = rect.top + rect.height * 0.5 - viewportHeight * 0.5;
    const target = clamp(-centerDelta * speed, -28, 28);
    const { value, settled } = stepParallaxValue(img, target);
    img.style.transform = `scale(1.12) translate3d(0, ${value.toFixed(2)}px, 0)`;
    if (!settled) needsAnotherFrame = true;
  });

  fgLayers.forEach((el) => {
    if (!isDesktop) {
      el.style.transform = '';
      return;
    }
    const speed = (Number(el.getAttribute('data-parallax-foreground')) || 0.05) * 0.75;
    const target = clamp(-scrollY * speed, -18, 18);
    const { value, settled } = stepParallaxValue(el, target);
    el.style.transform = `translate3d(0, ${value.toFixed(2)}px, 0)`;
    if (!settled) needsAnotherFrame = true;
  });

  if (needsAnotherFrame) {
    scheduleParallaxUpdate();
  }
}

function scheduleParallaxUpdate() {
  if (parallaxRafId !== null) return;
  parallaxRafId = window.requestAnimationFrame(updateParallax);
}

function closeMobileMenu() {
  if (!mobileMenu || !mobileMenuToggle) return;
  mobileMenu.hidden = true;
  mobileMenuToggle.setAttribute('aria-expanded', 'false');
  mobileMenuToggle.setAttribute('aria-label', 'Open navigation menu');
  if (menuIconOpen) menuIconOpen.hidden = false;
  if (menuIconClose) menuIconClose.hidden = true;
}

function toggleMobileMenu() {
  if (!mobileMenu || !mobileMenuToggle) return;
  const isCurrentlyOpen = !mobileMenu.hidden;
  const nextOpen = !isCurrentlyOpen;
  mobileMenu.hidden = !nextOpen;
  mobileMenuToggle.setAttribute('aria-expanded', String(nextOpen));
  mobileMenuToggle.setAttribute(
    'aria-label',
    nextOpen ? 'Close navigation menu' : 'Open navigation menu'
  );
  if (menuIconOpen) menuIconOpen.hidden = nextOpen;
  if (menuIconClose) menuIconClose.hidden = !nextOpen;
}

function updateActiveNavButtons(targetSection) {
  navButtons.forEach((button) => {
    const target = button.getAttribute('data-nav-target');
    const isActive = target === targetSection;
    button.classList.toggle('is-active', isActive);
    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });
}

function revealSectionImmediate(targetSection) {
  sectionViews.forEach((view) => {
    const viewId = view.getAttribute('data-section-view');
    view.classList.remove('is-leaving', 'is-entering');
    if (viewId === targetSection) {
      view.removeAttribute('hidden');
    } else {
      view.setAttribute('hidden', '');
    }
  });
}

function showSection(sectionId, animate = true) {
  const targetSection = VALID_SECTIONS.includes(sectionId) ? sectionId : 'home';

  updateActiveNavButtons(targetSection);
  closeMobileMenu();

  if (targetSection === currentSectionId && animate) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (sectionTransitionTimer) {
    window.clearTimeout(sectionTransitionTimer);
    sectionTransitionTimer = null;
  }

  if (!animate || prefersReducedMotion()) {
    currentSectionId = targetSection;
    revealSectionImmediate(targetSection);
    if (animate) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    scheduleParallaxUpdate();
    return;
  }

  const outgoingView = Array.from(sectionViews).find(
    (view) => !view.hasAttribute('hidden') && view.getAttribute('data-section-view') !== targetSection
  );
  const incomingView = Array.from(sectionViews).find(
    (view) => view.getAttribute('data-section-view') === targetSection
  );

  currentSectionId = targetSection;

  const enterIncoming = () => {
    sectionViews.forEach((view) => {
      if (view !== incomingView) {
        view.classList.remove('is-leaving', 'is-entering');
        view.setAttribute('hidden', '');
      }
    });

    if (!incomingView) return;
    incomingView.classList.remove('is-leaving');
    incomingView.classList.add('is-entering');
    incomingView.removeAttribute('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });
    scheduleParallaxUpdate();

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        incomingView.classList.remove('is-entering');
      });
    });
  };

  if (outgoingView) {
    outgoingView.classList.remove('is-entering');
    outgoingView.classList.add('is-leaving');
    sectionTransitionTimer = window.setTimeout(() => {
      sectionTransitionTimer = null;
      enterIncoming();
    }, 480);
  } else {
    enterIncoming();
  }
}

function showService(serviceId, animate = true) {
  const targetService = VALID_SERVICES.includes(serviceId) ? serviceId : 'accounting';

  serviceTabs.forEach((tab) => {
    const tabId = tab.getAttribute('data-service-tab');
    const isSelected = tabId === targetService;
    tab.classList.toggle('is-active', isSelected);
    tab.setAttribute('aria-selected', String(isSelected));
  });

  if (targetService === currentServiceId && animate) {
    return;
  }

  if (serviceTransitionTimer) {
    window.clearTimeout(serviceTransitionTimer);
    serviceTransitionTimer = null;
  }

  if (!animate || prefersReducedMotion()) {
    currentServiceId = targetService;
    servicePanels.forEach((panel) => {
      const panelId = panel.getAttribute('data-service-panel');
      panel.classList.remove('is-leaving', 'is-entering');
      if (panelId === targetService) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', '');
      }
    });
    return;
  }

  const outgoingPanel = Array.from(servicePanels).find(
    (panel) => !panel.hasAttribute('hidden') && panel.getAttribute('data-service-panel') !== targetService
  );
  const incomingPanel = Array.from(servicePanels).find(
    (panel) => panel.getAttribute('data-service-panel') === targetService
  );

  currentServiceId = targetService;

  const enterPanel = () => {
    servicePanels.forEach((panel) => {
      if (panel !== incomingPanel) {
        panel.classList.remove('is-leaving', 'is-entering');
        panel.setAttribute('hidden', '');
      }
    });

    if (!incomingPanel) return;
    incomingPanel.classList.remove('is-leaving');
    incomingPanel.classList.add('is-entering');
    incomingPanel.removeAttribute('hidden');
    scheduleParallaxUpdate();

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        incomingPanel.classList.remove('is-entering');
      });
    });
  };

  if (outgoingPanel) {
    outgoingPanel.classList.remove('is-entering');
    outgoingPanel.classList.add('is-leaving');
    serviceTransitionTimer = window.setTimeout(() => {
      serviceTransitionTimer = null;
      enterPanel();
    }, 280);
  } else {
    enterPanel();
  }
}

function setFieldError(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) return;
  if (message) {
    inputEl.classList.add('is-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    inputEl.classList.remove('is-invalid');
    inputEl.setAttribute('aria-invalid', 'false');
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
}

function initializeApp() {
  async function sendToEmail(formElement) {
  const data = Object.fromEntries(new FormData(formElement));

  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });

  const result = await res.json();
  return result.success === true;
  }
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }
  navButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.getAttribute('data-nav-target');
      if (target) {
        showSection(target);
      }
    });
  });

  serviceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const serviceId = tab.getAttribute('data-service-tab');
      if (serviceId) {
        showService(serviceId);
      }
    });
  });

  serviceJumpButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const serviceId = button.getAttribute('data-jump-service');
      if (serviceId) {
        showService(serviceId, false);
      }
      showSection('services');
    });
  });

  inquireServiceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const serviceKey = button.getAttribute('data-inquire-service');
      if (serviceKey && serviceSelect && SERVICE_VALUE_MAP[serviceKey]) {
        serviceSelect.value = SERVICE_VALUE_MAP[serviceKey];
      }
      showSection('contact');
    });
  });

  if (mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', toggleMobileMenu);
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileMenu();
    }
  });

  if (copyPhoneBtn && copyPhoneLabel) {
    copyPhoneBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('926-70007-19');
        copyPhoneLabel.textContent = 'Copied';
        if (copyPhoneTimerId) {
          window.clearTimeout(copyPhoneTimerId);
        }
        copyPhoneTimerId = window.setTimeout(() => {
          copyPhoneLabel.textContent = 'Copy';
        }, 2500);
      } catch {
        copyPhoneLabel.textContent = 'Copy';
      }
    });
  }

  if (copyEmailBtn && copyEmailLabel) {
    copyEmailBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('western_consultancy_india@outlook.in');
        copyEmailLabel.textContent = 'Copied';
        if (copyTimerId) {
          window.clearTimeout(copyTimerId);
        }
        copyTimerId = window.setTimeout(() => {
          copyEmailLabel.textContent = 'Copy';
        }, 2500);
      } catch {
        copyEmailLabel.textContent = 'Copy';
      }
    });
  }

  if (nameInput) {
    nameInput.addEventListener('input', () => setFieldError(nameInput, nameError, ''));
  }
  if (emailInput) {
    emailInput.addEventListener('input', () => setFieldError(emailInput, emailError, ''));
  }
  if (messageInput) {
    messageInput.addEventListener('input', () => setFieldError(messageInput, messageError, ''));
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const nameVal = nameInput && 'value' in nameInput ? String(nameInput.value).trim() : '';
      const emailVal = emailInput && 'value' in emailInput ? String(emailInput.value).trim() : '';
      const serviceVal =
        serviceSelect && 'value' in serviceSelect
          ? String(serviceSelect.value)
          : 'Accounting';
      const messageVal =
        messageInput && 'value' in messageInput ? String(messageInput.value).trim() : '';

      let hasError = false;

      if (!nameVal) {
        setFieldError(nameInput, nameError, 'Please enter your full name.');
        hasError = true;
      } else {
        setFieldError(nameInput, nameError, '');
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailVal) {
        setFieldError(emailInput, emailError, 'Please enter your business email address.');
        hasError = true;
      } else if (!emailPattern.test(emailVal)) {
        setFieldError(emailInput, emailError, 'Please enter a valid email address.');
        hasError = true;
      } else {
        setFieldError(emailInput, emailError, '');
      }

      if (messageVal.length < 10) {
        setFieldError(
          messageInput,
          messageError,
          'Please include a brief overview of at least 10 characters.'
        );
        hasError = true;
      } else {
        setFieldError(messageInput, messageError, '');
      }

      if (hasError) return;

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      let sent = false;
      try {
         sent = await sendToEmail(contactForm);
      } catch {
        sent = false;
      }

      if (submitBtn) {
       submitBtn.disabled = false;
       submitBtn.textContent = 'Send Inquiry';
      }

      if (!sent) {
       setFieldError(
         messageInput,
         messageError,
        'Message could not be sent. Please try again or email us directly.'
        );
        return;
      }

      if (confirmName) confirmName.textContent = nameVal;
      if (confirmService) confirmService.textContent = serviceVal;
      if (confirmEmail) confirmEmail.textContent = emailVal;
      if (confirmMessage) confirmMessage.textContent = messageVal;

      contactForm.hidden = true;
      if (contactConfirmation) {
        contactConfirmation.hidden = false;
      }

      if (nameInput && 'value' in nameInput) nameInput.value = '';
      if (emailInput && 'value' in emailInput) emailInput.value = '';
      if (messageInput && 'value' in messageInput) messageInput.value = '';
    });
  }

  if (resetInquiryBtn && contactForm && contactConfirmation) {
    resetInquiryBtn.addEventListener('click', () => {
      contactConfirmation.hidden = true;
      contactForm.hidden = false;
    });
  }

  window.addEventListener('scroll', scheduleParallaxUpdate, { passive: true });
  window.addEventListener('resize', scheduleParallaxUpdate, { passive: true });

  showSection('home', false);
  showService('accounting', false);
  scheduleParallaxUpdate();
}

initializeApp();
