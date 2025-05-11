// =============================================
// CMS ENHANCED JAVASCRIPT - MAIN FILE
// Designed for simplicity, usability and accessibility
// =============================================

// Flag for unsaved changes
let hasUnsavedChanges = false;

// When DOM is loaded, initialize application
document.addEventListener('DOMContentLoaded', () => {
    // Set up navigation buttons
    document.querySelectorAll('nav button').forEach(button => {
        button.addEventListener('click', function() {
            const sectionId = this.dataset.section;
            
            // Hide all sections
            document.querySelectorAll('section').forEach(section => {
                section.classList.remove('active');
            });
            
            // Show selected section
            document.getElementById(sectionId).classList.add('active');
            
            // Update nav buttons
            document.querySelectorAll('nav button').forEach(btn => {
                btn.classList.toggle('active', btn === this);
            });
            
            // Load section data
            showSection(sectionId);
        });
    });

    // Initialize forms
    document.querySelectorAll('form').forEach(form => {
        if (form.id === 'announcement-form') {
            form.addEventListener('submit', handleAnnouncementSubmit);
        } else if (form.id === 'reflection-form') {
            form.addEventListener('submit', handleReflectionSubmit);
        } else if (form.id === 'event-form') {
            form.addEventListener('submit', handleEventSubmit);
        } else if (form.id === 'testimonial-form') {
            form.addEventListener('submit', handleTestimonialSubmit);
        } else if (form.id === 'template-form') {
            form.addEventListener('submit', handleTemplateSubmit);
        } else if (form.id === 'mass-email-form') {
            form.addEventListener('submit', handleMassEmailSubmit);
        } else if (form.id === 'single-email-form') {
            form.addEventListener('submit', handleSingleEmailSubmit);
        }
    });

    // Track form changes
    document.querySelectorAll('form').forEach(form => {
        // Track input changes
        form.querySelectorAll('input, textarea, select').forEach(element => {
            element.addEventListener('change', () => {
                hasUnsavedChanges = true;
            });
            
            if (element.tagName === 'TEXTAREA' || element.type === 'text') {
                element.addEventListener('input', () => {
                    hasUnsavedChanges = true;
                });
            }
        });
        
        // Reset flag on submit
        form.addEventListener('submit', () => {
            hasUnsavedChanges = false;
        });
    });

    // Template buttons
    if (document.getElementById('new-template-btn')) {
        document.getElementById('new-template-btn').addEventListener('click', () => {
            document.getElementById('template-form-title').textContent = 'Nueva Plantilla';
            document.getElementById('template-id').value = '';
            document.getElementById('template-form').reset();
            document.getElementById('template-form-container').style.display = 'block';
            document.getElementById('template-form-container').scrollIntoView({ behavior: 'smooth' });
        });
    }

    if (document.getElementById('cancel-template-btn')) {
        document.getElementById('cancel-template-btn').addEventListener('click', () => {
            document.getElementById('template-form-container').style.display = 'none';
        });
    }

    // Email template select change events
    if (document.getElementById('mass-email-template')) {
        document.getElementById('mass-email-template').addEventListener('change', (e) => {
            loadTemplateContent(e.target.value, 'mass');
        });
    }

    if (document.getElementById('single-email-template')) {
        document.getElementById('single-email-template').addEventListener('change', (e) => {
            loadTemplateContent(e.target.value, 'single');
        });
    }

    // Search event listeners
    document.querySelectorAll('.search-bar input').forEach(input => {
        input.addEventListener('input', (e) => {
            const searchTerm = e.target.value.trim();
            const section = e.target.closest('section').id;

            // Delay search to reduce load during typing
            clearTimeout(input.searchTimeout);
            input.searchTimeout = setTimeout(() => {
                switch (section) {
                    case 'announcements':
                        loadAnnouncements(searchTerm);
                        break;
                    case 'reflections':
                        loadReflections(searchTerm);
                        break;
                    case 'events':
                        loadEvents(searchTerm);
                        break;
                    case 'testimonials':
                        loadTestimonials(searchTerm);
                        break;
                    case 'comments':
                        // Check which tab is active
                        const activeTab = document.querySelector('#comments .tab.active').id;
                        if (activeTab === 'approved-comments-tab') {
                            loadApprovedComments(searchTerm);
                        } else if (activeTab === 'all-comments-tab') {
                            loadAllComments(searchTerm);
                        }
                        break;
                    case 'users':
                        // Implement user search if needed
                        break;
                }
            }, 300);
        });
    });

    // Initialize tab functionality
    document.querySelectorAll('.tabs .tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            // Get parent tabs container
            const tabsContainer = e.target.closest('.tabs');

            // Get related tab content container
            const tabContents = tabsContainer.nextElementSibling.parentElement.querySelectorAll('.tab-content');

            // Remove active class from all tabs in this container
            tabsContainer.querySelectorAll('.tab').forEach(t => {
                t.classList.remove('active');
            });

            // Remove active class from all tab contents
            tabContents.forEach(c => {
                c.classList.remove('active');
            });

            // Add active class to clicked tab
            e.target.classList.add('active');

            // Show corresponding tab content
            const contentId = e.target.id.replace('-tab', '-content');
            document.getElementById(contentId)?.classList.add('active');
        });
    });

    // Initialize accessibility
    initAccessibility();

    // Set active section based on URL hash or default to dashboard
    const initialSection = location.hash ? location.hash.substring(1) : 'dashboard';
    document.querySelector(`[data-section="${initialSection}"]`)?.click();

    // Before unload warning for unsaved changes
    window.addEventListener('beforeunload', (e) => {
        if (hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = ''; // This text is usually ignored by browsers
            return ''; // This text is usually ignored by browsers
        }
    });
});

/**
 * Switch between sections
 * @param {string} sectionId - ID of section to show
 */
function showSection(sectionId) {
    // Confirm navigation if there are unsaved changes
    if (hasUnsavedChanges && !confirm('Hay cambios sin guardar. ¿Desea continuar?')) {
        return;
    }
    
    // Reset unsaved changes flag
    hasUnsavedChanges = false;
    
    // Hide all sections
    document.querySelectorAll('section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(sectionId).classList.add('active');
    
    // Update nav buttons
    document.querySelectorAll('nav button').forEach(button => {
        button.classList.toggle('active', button.dataset.section === sectionId);
    });
    
    // Load data based on section
    switch (sectionId) {
        case 'dashboard':
            updateDashboardStats();
            break;
        case 'announcements':
            loadAnnouncements();
            break;
        case 'reflections':
            loadReflections();
            break;
        case 'events':
            loadEvents();
            break;
        case 'testimonials':
            loadTestimonials();
            loadUsers('testimonial-author');
            break;
        case 'emails':
            loadUsers('single-email-user');
            loadTemplates();
            loadEmailLogs();
            break;
        case 'comments':
            loadPendingComments();
            break;
        case 'users':
            loadUsers();
            break;
    }
    
    // Update URL hash
    history.pushState(null, null, `#${sectionId}`);
}