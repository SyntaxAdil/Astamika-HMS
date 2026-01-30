/* ==================== ASTMIKA HMS - Main JavaScript with Scrollspy ==================== */

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Initialize Scrollspy
    initializeScrollspy();
    
    // Initialize Counter Animation
    initializeCounters();
    
    // Initialize Back to Top Button
    initializeBackToTopButton();

        // Initialize Waypointer Counter Animation
        initializeWaypointerCounters();
    
    // Initialize AOS (Animate On Scroll)
    AOS.init({
        duration: 1000,
        easing: 'ease-in-out',
        once: true,
        offset: 100
    });

    // Bootstrap carousel auto-initializes with data-bs-ride="carousel"
    
    // Lazy Load Images
    lazyLoadImages();

    // Form Validations
    setupFormValidations();

    // Set minimum date for appointment
    setMinimumAppointmentDate();

    // Smooth Scrolling
    setupSmoothScrolling();

    // Form Submissions
    handleAppointmentSubmit();
    handleFeedbackSubmit();
    
    // Setup event listeners
    setupEventListeners();
});

/* ==================== COUNTER ANIMATION ==================== */

function initializeCounters() {
    const counterNumbers = document.querySelectorAll('.counter-number');
    let hasStarted = false;

    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !hasStarted) {
                hasStarted = true;
                counterNumbers.forEach(counter => {
                    animateCounter(counter);
                });
            }
        });
    }, { threshold: 0.5 });

    const countersSection = document.querySelector('.counter-section');
    if (countersSection) {
        counterObserver.observe(countersSection);
    }
}

function animateCounter(element) {
    const target = parseInt(element.getAttribute('data-target'));
    const duration = 2000; // 2 seconds
    const start = 0;
    const increment = target / (duration / 16); // 16ms per frame
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target.toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 16);
}

/* ==================== OWL CAROUSEL INITIALIZATION ==================== */

    /* ==================== WAYPOINTER COUNTER ANIMATION ==================== */

    function initializeWaypointerCounters() {
        const counters = document.querySelectorAll('.waypointer-counter');
        let hasStarted = false;

        const waypointObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !hasStarted) {
                    hasStarted = true;
                    counters.forEach(counter => {
                        animateWaypointerCounter(counter);
                    });
                }
            });
        }, { threshold: 0.5 });

        const waypointSection = document.querySelector('.waypointer-section');
        if (waypointSection) {
            waypointObserver.observe(waypointSection);
        }
    }

    function animateWaypointerCounter(element) {
        const target = parseInt(element.getAttribute('data-target'));
        const duration = 2000;
        const start = 0;
        const increment = target / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target.toLocaleString();
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current).toLocaleString();
            }
        }, 16);
    }

function initializeDoctorsCarousel() {
    if (typeof jQuery !== 'undefined') {
        jQuery(document).ready(function($) {
            if ($('.doctors-carousel').length) {
                $('.doctors-carousel').owlCarousel({
                    loop: true,
                    margin: 20,
                    autoplay: true,
                    autoplayTimeout: 5000,
                    autoplayHoverPause: true,
                    smartSpeed: 800,
                    responsive: {
                        0: {
                            items: 1
                        },
                        600: {
                            items: 2
                        },
                        1000: {
                            items: 3
                        }
                    },
                    nav: true,
                    navText: ['<i class="fas fa-chevron-left"></i>', '<i class="fas fa-chevron-right"></i>'],
                    dots: true
                });
            }
        });
    }
}

/* ==================== BACK TO TOP BUTTON ==================== */

function initializeBackToTopButton() {
    const backToTopBtn = document.getElementById('backToTop');
    
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
        });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
}

/* ==================== SCROLLSPY IMPLEMENTATION ==================== */

function initializeScrollspy() {
    // Create a scrollspy implementation
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link-modern');
    const navbar = document.querySelector('.navbar');
    
    // Add scroll event listener
    window.addEventListener('scroll', function() {
        // Add glassmorphism effect to navbar on scroll
        if (navbar) {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        }
        
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            
            if (pageYOffset >= (sectionTop - 200)) {
                current = section.getAttribute('id');
            }
        });
        
        // Update active nav link
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-section') === current) {
                link.classList.add('active');
            }
        });
    });
}

function setupEventListeners() {
    // Click handlers for nav links to trigger scrollspy update
    const navLinks = document.querySelectorAll('.nav-link-modern');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            // Close navbar if mobile
            const navbar = document.querySelector('.navbar-collapse');
            if (navbar && navbar.classList.contains('show')) {
                const toggler = document.querySelector('.navbar-toggler');
                toggler.click();
            }
        });
    });
}

/* ==================== LAZY LOADING IMAGES ==================== */

function lazyLoadImages() {
    const images = document.querySelectorAll('img[loading="lazy"]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.src;
                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        });

        images.forEach(img => imageObserver.observe(img));
    } else {
        // Fallback for browsers that don't support IntersectionObserver
        images.forEach(img => {
            img.classList.add('loaded');
        });
    }
}

/* ==================== FORM VALIDATIONS ==================== */

function setupFormValidations() {
    // Email validation
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateEmail(this);
        });
    });

    // Phone validation
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('blur', function() {
            validatePhone(this);
        });
    });

    // Name validation
    const nameInputs = document.querySelectorAll('#patientName, #feedbackName');
    nameInputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateName(this);
        });
    });
}

function validateEmail(input) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(input.value);
    
    if (!isValid && input.value !== '') {
        input.classList.add('is-invalid');
        const errorElement = document.getElementById(input.id + 'Error');
        if (errorElement) {
            errorElement.classList.remove('d-none');
        }
    } else {
        input.classList.remove('is-invalid');
        const errorElement = document.getElementById(input.id + 'Error');
        if (errorElement) {
            errorElement.classList.add('d-none');
        }
    }
    
    return isValid;
}

function validatePhone(input) {
    const phoneRegex = /^[0-9\+\-\(\)\s]{10,15}$/;
    const isValid = phoneRegex.test(input.value) || input.value === '';
    
    if (!isValid) {
        input.classList.add('is-invalid');
    } else {
        input.classList.remove('is-invalid');
    }
    
    return isValid;
}

function validateName(input) {
    const nameRegex = /^[a-zA-Z\s]{2,}$/;
    const isValid = nameRegex.test(input.value);
    
    if (!isValid && input.value !== '') {
        input.classList.add('is-invalid');
        const errorElement = document.getElementById(input.id + 'Error');
        if (errorElement) {
            errorElement.classList.remove('d-none');
        }
    } else {
        input.classList.remove('is-invalid');
        const errorElement = document.getElementById(input.id + 'Error');
        if (errorElement) {
            errorElement.classList.add('d-none');
        }
    }
    
    return isValid;
}

/* ==================== APPOINTMENT DATE VALIDATION ==================== */

function setMinimumAppointmentDate() {
    const dateInput = document.getElementById('appointmentDate');
    if (dateInput) {
        const today = new Date();
        // Minimum appointment should be tomorrow
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const minDate = tomorrow.toISOString().split('T')[0];
        dateInput.setAttribute('min', minDate);
    }
}

/* ==================== SMOOTH SCROLLING ==================== */

function setupSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href !== '#') {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
}

/* ==================== APPOINTMENT FORM SUBMISSION ==================== */

function handleAppointmentSubmit() {
    const form = document.getElementById('appointmentForm');
    if (!form) return;

    form.addEventListener('submit', function(e) {
        e.preventDefault();

        // Validate all fields
        const name = document.getElementById('patientName').value.trim();
        const age = document.getElementById('patientAge').value;
        const email = document.getElementById('patientEmail').value.trim();
        const phone = document.getElementById('patientPhone').value.trim();
        const doctor = document.getElementById('doctorSelect').value;
        const date = document.getElementById('appointmentDate').value;
        const termsCheck = document.getElementById('termsCheck').checked;

        // Validation
        if (!name || !age || !email || !phone || !doctor || !date || !termsCheck) {
            showAlert('Please fill all required fields and accept terms', 'danger');
            return;
        }

        if (!validateEmail(document.getElementById('patientEmail'))) {
            showAlert('Please enter a valid email address', 'danger');
            return;
        }

        if (!validatePhone(document.getElementById('patientPhone'))) {
            showAlert('Please enter a valid phone number', 'danger');
            return;
        }

        // Prepare data
        const appointmentData = {
            patient_name: name,
            patient_age: age,
            patient_email: email,
            patient_phone: phone,
            doctor_id: doctor,
            appointment_date: date,
            reason_for_visit: document.getElementById('reasonVisit').value.trim(),
            timestamp: new Date().toISOString()
        };

        // Save to localStorage (for offline capability)
        saveAppointmentData(appointmentData);

        // Show success message
        showAlert('Appointment booked successfully! We will contact you soon.', 'success');

        // Reset form
        form.reset();
    });
}

function saveAppointmentData(data) {
    let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
    appointments.push(data);
    localStorage.setItem('appointments', JSON.stringify(appointments));
}

/* ==================== FEEDBACK FORM SUBMISSION ==================== */

function handleFeedbackSubmit() {
    const form = document.getElementById('feedbackForm');
    if (!form) return;

    form.addEventListener('submit', function(e) {
        e.preventDefault();

        const name = document.getElementById('feedbackName').value.trim();
        const email = document.getElementById('feedbackEmail').value.trim();
        const rating = document.querySelector('input[name="rating"]:checked');
        const message = document.getElementById('feedbackMessage').value.trim();

        // Validation
        if (!name || !email || !rating || !message) {
            showAlert('Please fill all feedback fields', 'danger');
            return;
        }

        if (!validateEmail(document.getElementById('feedbackEmail'))) {
            showAlert('Please enter a valid email address', 'danger');
            return;
        }

        const feedbackData = {
            name: name,
            email: email,
            rating: rating.value,
            message: message,
            timestamp: new Date().toISOString()
        };

        // Save to localStorage
        saveFeedbackData(feedbackData);

        // Show success message
        showAlert('Thank you for your feedback! We appreciate your input.', 'success');

        // Reset form
        form.reset();
    });
}

function saveFeedbackData(data) {
    let feedbacks = JSON.parse(localStorage.getItem('feedbacks')) || [];
    feedbacks.push(data);
    localStorage.setItem('feedbacks', JSON.stringify(feedbacks));
}

/* ==================== ALERT HELPER ==================== */

function showAlert(message, type = 'info') {
    // Create alert element
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.setAttribute('role', 'alert');
    alertDiv.style.cssText = `
        top: 80px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
    `;
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(alertDiv);

    // Auto remove after 5 seconds
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

/* ==================== DYNAMIC DATA LOADING ==================== */

function loadDoctorsData() {
    // Doctors are loaded from API in each page
    // No hardcoded data here
    return [];
}

/* ==================== SCROLL ANIMATIONS ==================== */

window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 100) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

/* ==================== UTILITY FUNCTIONS ==================== */

// Format phone number
function formatPhoneNumber(phoneNumber) {
    const cleaned = phoneNumber.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        return `+880 ${match[1]} ${match[2]} ${match[3]}`;
    }
    return phoneNumber;
}

// Format date
function formatDate(date) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('en-US', options);
}

// Get current time
function getCurrentTime() {
    const now = new Date();
    return {
        hours: String(now.getHours()).padStart(2, '0'),
        minutes: String(now.getMinutes()).padStart(2, '0'),
        seconds: String(now.getSeconds()).padStart(2, '0')
    };
}

/* ==================== PAGE LOAD PERFORMANCE ==================== */

// Log page performance metrics
window.addEventListener('load', function() {
    try {
        if (window.performance && window.performance.timing) {
            const perfData = window.performance.timing;
            const navStart = perfData.navigationStart;
            const loadEnd = perfData.loadEventEnd;
            
            // Validate timing values
            if (navStart > 0 && loadEnd > navStart) {
                const pageLoadTime = loadEnd - navStart;
                console.log('✅ Page Load Time: ' + pageLoadTime + 'ms');
            } else if (window.performance.now) {
                // Fallback to performance.now()
                console.log('✅ Page is ready (high-resolution timing used)');
            }
        } else if (window.performance && window.performance.measure) {
            // Use modern Performance API
            console.log('✅ Page loaded successfully');
        }
    } catch (e) {
        console.warn('Could not measure performance:', e.message);
    }
});

/* ==================== ERROR HANDLING ==================== */

window.addEventListener('error', function(e) {
    console.error('Error:', e.message, e.filename, e.lineno);
    // Can be used to log errors to server
});

// Export functions if used in modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateEmail,
        validatePhone,
        validateName,
        formatPhoneNumber,
        formatDate,
        showAlert
    };
}
