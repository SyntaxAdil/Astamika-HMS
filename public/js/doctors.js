/**
 * ASTAMIKA - Doctors Loading Module
 * Handles dynamic doctor carousel and form population using Slick Carousel
 * Updated with modern beautiful card design
 */

(function() {
    'use strict';

    // Load doctors from API when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeDoctors);
    } else {
        initializeDoctors();
    }

    function initializeDoctors() {
        loadDoctorsCarousel();
        loadDoctorsForAppointmentForm();
    }

    /**
     * Load and render doctors carousel from API using Slick Carousel
     */
    function loadDoctorsCarousel() {
        const carousel = document.querySelector('#doctorCarouselContainer');
        if (!carousel) return;

        // Show loading state
        carousel.innerHTML = `
            <div class="text-center p-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading doctors...</span>
                </div>
                <p class="text-muted mt-2">Loading doctors...</p>
            </div>
        `;

        // Load from API - Use absolute URL pointing to localhost
        const apiUrl = 'http://localhost/Astamika/backend/api/doctors.php?action=list';
        
        fetch(apiUrl)
            .then(response => {
                if (!response.ok) throw new Error('API Error: ' + response.status);
                return response.json();
            })
            .then(data => {
                if (data.success && data.data && Array.isArray(data.data)) {
                    const doctors = data.data.filter(d => d.status !== 'inactive');

                    if (doctors.length === 0) {
                        carousel.innerHTML = '<div class="alert alert-info">No doctors available</div>';
                        return;
                    }

                    // Build Slick Carousel HTML
                    buildSlickCarousel(carousel, doctors);

                    // Cache for offline access
                    localStorage.setItem('doctorsCache', JSON.stringify(doctors));

                    console.log('✅ Doctors carousel loaded with ' + doctors.length + ' doctors');
                } else {
                    throw new Error('Invalid API response');
                }
            })
            .catch(error => {
                console.error('Failed to load doctors from API:', error);
                loadDoctorsCarouselFromCache();
            });
    }

    /**
     * Build Slick Carousel HTML structure - Full image style
     */
    function buildSlickCarousel(container, doctors) {
        // Create carousel items with full image in gradient background
        const items = doctors.map((doctor) => {
            const fullName = doctor.name || (doctor.first_name + ' ' + doctor.last_name);
            // Use proper portrait image or fallback
            const imageUrl = doctor.image_url || 
                `https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=220&fit=crop&q=80`;
            
            const isAvailable = doctor.status === 'active' || doctor.available !== false;
            const rating = doctor.rating || '4.8';
            const reviews = doctor.reviews || '100';
            const experience = doctor.experience_years || '5';
            
            return `
                <div class="doctor-card">
                    <div class="doctor-image">
                        <img src="${imageUrl}" 
                             alt="Dr. ${fullName}" 
                             loading="lazy"
                             onerror="this.src='https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=220&fit=crop&q=80'">
                        <div class="doctor-badge-overlay">
                            <span class="badge ${isAvailable ? 'bg-success' : 'bg-secondary'}">
                                ${isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                        </div>
                    </div>
                    <div class="doctor-info">
                        <h4>Dr. ${fullName}</h4>
                        <span class="doctor-specialty">${doctor.specialty || 'Medical Professional'}</span>
                        <p class="text-muted">${doctor.qualification || 'MBBS'}</p>
                        <div class="doctor-stats">
                            <div class="doctor-stat-item">
                                <i class="fas fa-star"></i>
                                <span class="stat-value">${rating}</span>
                            </div>
                            <div class="doctor-stat-item">
                                <i class="fas fa-users"></i>
                                <span class="stat-value">${reviews}+</span>
                            </div>
                            <div class="doctor-stat-item">
                                <i class="fas fa-briefcase"></i>
                                <span class="stat-value">${experience}y</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Build carousel HTML
        const carouselHTML = `
            <div class="doctor-carousel">
                ${items}
            </div>
        `;

        container.innerHTML = carouselHTML;
        
        // Initialize Slick carousel
        initializeSlickCarousel();
    }

    /**
     * Initialize Slick carousel with settings
     */
    function initializeSlickCarousel() {
        try {
            if (typeof jQuery !== 'undefined' && jQuery.fn.slick) {
                jQuery('.doctor-carousel').slick({
                    infinite: true,
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    autoplay: true,
                    autoplaySpeed: 3000,
                    speed: 600,
                    dots: true,
                    arrows: true,
                    pauseOnHover: true,
                    prevArrow: '<button type="button" class="slick-prev"></button>',
                    nextArrow: '<button type="button" class="slick-next"></button>',
                    responsive: [
                        {
                            breakpoint: 1024,
                            settings: {
                                slidesToShow: 2,
                                slidesToScroll: 1
                            }
                        },
                        {
                            breakpoint: 768,
                            settings: {
                                slidesToShow: 1,
                                slidesToScroll: 1
                            }
                        }
                    ]
                });
                console.log('✅ Slick carousel initialized successfully');
            } else {
                console.warn('jQuery or Slick not loaded yet, retrying...');
                // Retry after delay
                setTimeout(initializeSlickCarousel, 500);
            }
        } catch (e) {
            console.warn('Slick carousel initialization error:', e.message);
        }
    }

    /**
     * Load doctors from localStorage cache
     */
    function loadDoctorsCarouselFromCache() {
        const carousel = document.querySelector('#doctorCarouselContainer');
        if (!carousel) return;

        const cached = localStorage.getItem('doctorsCache');
        if (cached) {
            try {
                const doctors = JSON.parse(cached);
                buildSlickCarousel(carousel, doctors);
                console.log('✅ Loaded ' + doctors.length + ' doctors from cache');
            } catch (e) {
                console.error('Error loading cached doctors:', e);
                showFallbackMessage(carousel);
            }
        } else {
            showFallbackMessage(carousel);
        }
    }

    /**
     * Show fallback message
     */
    function showFallbackMessage(carousel) {
        carousel.innerHTML = `
            <div class="alert alert-warning text-center">
                <i class="fas fa-exclamation-triangle"></i>
                Unable to load doctors. Please refresh the page.
            </div>
        `;
    }

    /**
     * Load doctors for appointment form dropdown
     */
    function loadDoctorsForAppointmentForm() {
        const doctorSelect = document.getElementById('doctorSelect');
        if (!doctorSelect) return;

        // Use absolute URL pointing to localhost
        const apiUrl = 'http://localhost/Astamika/backend/api/doctors.php?action=list';

        // Try API first
        fetch(apiUrl)
            .then(response => {
                if (!response.ok) throw new Error('API Error: ' + response.status);
                return response.json();
            })
            .then(data => {
                if (data.success && data.data && Array.isArray(data.data)) {
                    populateDoctorSelect(data.data);
                    localStorage.setItem('doctorsFormCache', JSON.stringify(data.data));
                } else {
                    throw new Error('Invalid response');
                }
            })
            .catch(error => {
                console.error('Failed to load doctors for form:', error);
                loadDoctorsFormFromCache();
            });
    }

    /**
     * Load doctors form from cache
     */
    function loadDoctorsFormFromCache() {
        const doctorSelect = document.getElementById('doctorSelect');
        if (!doctorSelect) return;

        const cached = localStorage.getItem('doctorsFormCache');
        if (cached) {
            try {
                const doctors = JSON.parse(cached);
                populateDoctorSelect(doctors);
            } catch (e) {
                console.error('Error loading cached doctors for form:', e);
            }
        }
    }

    /**
     * Populate doctor select dropdown
     */
    function populateDoctorSelect(doctors) {
        const doctorSelect = document.getElementById('doctorSelect');
        if (!doctorSelect) return;

        doctorSelect.innerHTML = '<option value="">-- Choose a Doctor --</option>';

        const activeDoctors = doctors.filter(d => d.status !== 'inactive');

        activeDoctors.forEach(doctor => {
            const fullName = doctor.name || (doctor.first_name + ' ' + doctor.last_name);
            const option = document.createElement('option');
            option.value = doctor.id;
            option.textContent = `Dr. ${fullName}${doctor.specialty ? ' (' + doctor.specialty + ')' : ''}`;
            option.dataset.doctorId = doctor.id;
            option.dataset.doctorName = fullName;
            doctorSelect.appendChild(option);
        });

        // Auto-select first doctor if available
        if (activeDoctors.length > 0) {
            doctorSelect.value = activeDoctors[0].id;
        }

        console.log('✅ Populated appointment form with ' + activeDoctors.length + ' doctors');
    }

})();