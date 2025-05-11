// =============================================
// CMS ENHANCED JAVASCRIPT
// Designed for simplicity, usability and accessibility
// =============================================

document.addEventListener('DOMContentLoaded', () => {


        // Set up navigation buttons loadusers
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
                // (This would call your existing data loading functions)
            });
        });


    // =============================================
    // GENERAL UTILITIES
    // =============================================

    /**
     * Show toast notification
     * @param {string} message - Message to display
     * @param {boolean} isError - Whether to show as error
     */
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        if (isError) {
            toast.classList.add('error');
        } else {
            toast.classList.remove('error');
        }
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 5000); // Extended display time for better readability
    }

/**
 * Improved API request with better error handling loadAnnouncements
 * @param {string} url - Endpoint URL
 * @param {string} method - HTTP method
 * @param {object} data - Request data
 * @returns {Promise<object>} API response
 */
async function makeApiRequest(url, method = 'GET', data = null) {
    try {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include' // Include cookies for auth
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        // Show loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'block';
        });

        // Add timestamp to GET requests to prevent caching
        const requestUrl = method === 'GET' 
            ? `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}` 
            : url;

        console.log(`Making ${method} request to ${requestUrl}`);
        const response = await fetch(requestUrl, options);
        
        // Hide loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'none';
        });
        
        const responseData = await response.json();
        
        if (!response.ok) {
            console.error('Server responded with error:', responseData);
            throw new Error(responseData.message || `Error: ${response.status} ${response.statusText}`);
        }

        return responseData;
    } catch (error) {
        console.error('API request failed:', error);
        
        // Hide loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'none';
        });
        
        // Show error toast
        if (typeof showToast === 'function') {
            showToast(error.message || 'Error en la solicitud', true);
        }
        
        throw error;
    }
}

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

    /**
     * Format date to readable string
     * @param {string|Date} date - Date to format
     * @returns {string} Formatted date
     */
    function formatDate(date) {
        if (!date) return 'N/A';
        
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Fecha inválida';
        
        return d.toLocaleDateString('es-ES', {
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Create confirmation dialog
     * @param {string} message - Message to display
     * @param {function} onConfirm - Function to call on confirm
     * @param {function} onCancel - Function to call on cancel
     */
    function confirmAction(message, onConfirm, onCancel = null) {
        // Create custom confirmation dialog for better accessibility
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.background = 'rgba(0,0,0,0.5)';
        overlay.style.zIndex = '1000';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        
        const dialog = document.createElement('div');
        dialog.style.background = 'white';
        dialog.style.padding = '2rem';
        dialog.style.borderRadius = '8px';
        dialog.style.maxWidth = '500px';
        dialog.style.width = '90%';
        dialog.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
        
        const title = document.createElement('h3');
        title.textContent = 'Confirmar Acción';
        title.style.marginTop = '0';
        
        const text = document.createElement('p');
        text.textContent = message;
        text.style.fontSize = '1.1rem';
        
        const buttons = document.createElement('div');
        buttons.style.display = 'flex';
        buttons.style.justifyContent = 'flex-end';
        buttons.style.gap = '1rem';
        buttons.style.marginTop = '1.5rem';
        
        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'Cancelar';
        cancelBtn.className = 'secondary';
        cancelBtn.style.padding = '0.75rem 1.5rem';
        
        const confirmBtn = document.createElement('button');
        confirmBtn.textContent = 'Confirmar';
        confirmBtn.className = 'danger';
        confirmBtn.style.padding = '0.75rem 1.5rem';
        
        buttons.appendChild(cancelBtn);
        buttons.appendChild(confirmBtn);
        
        dialog.appendChild(title);
        dialog.appendChild(text);
        dialog.appendChild(buttons);
        
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);
        
        confirmBtn.focus();
        
        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            if (onCancel) onCancel();
        });
        
        confirmBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            onConfirm();
        });
        
        // Close on Escape key
        document.addEventListener('keydown', function escapeHandler(e) {
            if (e.key === 'Escape') {
                document.body.removeChild(overlay);
                if (onCancel) onCancel();
                document.removeEventListener('keydown', escapeHandler);
            }
        });
    }

    // Flag for unsaved changes
    let hasUnsavedChanges = false;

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

    // =============================================
    // DASHBOARD STATS
    // =============================================

    /**
     * Update dashboard statistics
     */
    async function updateDashboardStats() {
        try {
            // Check if stats are displayed
            if (!document.querySelector('.stats')) return;
            
            console.log('Updating dashboard stats...');
            
            // Load pending comments count
            const pendingCommentsResponse = await makeApiRequest('/comments/pending');
            if (pendingCommentsResponse.success) {
                const pendingComments = pendingCommentsResponse.data;
                
                // Add to recent activity if there are pending comments
                if (pendingComments.length > 0) {
                    const recentActivity = document.querySelector('.recent-activity');
                    
                    // Check if pending comments card already exists
                    if (!document.querySelector('.recent-activity .pending-comments-card')) {
                        const pendingCard = document.createElement('div');
                        pendingCard.className = 'card pending-comments-card';
                        pendingCard.innerHTML = `
                            <h3>Comentarios Pendientes</h3>
                            <p>${pendingComments.length} comentarios necesitan aprobación</p>
                            <div class="card-actions">
                                <button class="primary" onclick="showSection('comments')">Ver Comentarios</button>
                            </div>
                        `;
                        
                        recentActivity.appendChild(pendingCard);
                    }
                }
            }
        } catch (error) {
            console.error('Error updating dashboard:', error);
            showToast('Error al actualizar el dashboard', true);
        }
    }

    // =============================================
    // ANNOUNCEMENTS SECTION
    // =============================================

    /**
     * Handle announcement form submission
     * @param {Event} e - Form submit event
     */
    async function handleAnnouncementSubmit(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        
        try {
            submitBtn.textContent = 'Guardando...';
            submitBtn.disabled = true;
            
            const title = document.getElementById('announcement-title').value;
            const body = document.getElementById('announcement-body').value;
            const expirationDate = document.getElementById('announcement-date').value;
            const isPinned = document.getElementById('announcement-pinned').checked;
            
            const announcementData = {
                title,
                body,
                expirationDate: expirationDate ? new Date(expirationDate).toISOString() : null,
                isPinned
            };
            
            const isUpdate = submitBtn.dataset.id;
            let response;
            
            if (isUpdate) {
                response = await makeApiRequest(`/admin/announcements/${isUpdate}`, 'PUT', announcementData);
            } else {
                response = await makeApiRequest('/admin/announcements', 'POST', announcementData);
            }
            
            if (response.success) {
                // Reset form
                form.reset();
                
                // Reset update state
                if (isUpdate) {
                    submitBtn.textContent = originalText;
                    submitBtn.removeAttribute('data-id');
                }
                
                // Show success message
                showToast(isUpdate ? 'Anuncio actualizado correctamente' : 'Anuncio creado correctamente');
                
                // Reload announcements
                loadAnnouncements();
                
                // Update dashboard
                updateDashboardStats();
                
                // Reset unsaved changes flag
                hasUnsavedChanges = false;
            } else {
                throw new Error(response.message || 'Error en la operación');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast(error.message || 'Error al guardar el anuncio', true);
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    /**
     * Load and display announcements
     * @param {string} searchTerm - Optional search term to filter announcements
     */
    async function loadAnnouncements(searchTerm = '') {
        try {
            const container = document.getElementById('announcements-list');
            if (!container) return;
            
            container.innerHTML = '<div class="loading">Cargando anuncios...</div>';
            
            const response = await makeApiRequest('/admin/announcements');
            let announcements = response.data;
            
            container.innerHTML = '';
            
            if (!announcements || announcements.length === 0) {
                container.innerHTML = '<p class="no-data">No hay anuncios disponibles.</p>';
                return;
            }

            // Filter if search term exists
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                announcements = announcements.filter(a => 
                    a.title.toLowerCase().includes(term) || 
                    a.body.toLowerCase().includes(term)
                );
                
                if (announcements.length === 0) {
                    container.innerHTML = '<p class="no-data">No se encontraron anuncios que coincidan con la búsqueda.</p>';
                    return;
                }
            }
            
            // Sort announcements: first pinned, then by creation date (newest first)
            announcements.sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            // Create cards for each announcement
            announcements.forEach(announcement => {
                const expiresAtText = announcement.expiresAt 
                    ? `Expira: ${formatDate(announcement.expiresAt)}`
                    : 'Sin fecha de expiración';
                
                // Check if announcement is expired
                const isExpired = announcement.expiresAt && new Date(announcement.expiresAt) < new Date();
                
                const card = document.createElement('div');
                card.className = 'card';
                card.dataset.id = announcement._id; // Store ID in dataset for event handlers
                
                if (announcement.isPinned) {
                    card.classList.add('pinned');
                }
                
                if (isExpired) {
                    card.classList.add('expired');
                }
                
                // Update card HTML to use dataset ID for edit/delete buttons
                card.innerHTML = `
                    <div class="card-header">
                        <h3>${announcement.title}</h3>
                        <div class="card-badges">
                            ${announcement.isPinned ? '<span class="badge">Destacado</span>' : ''}
                            ${isExpired ? '<span class="badge expired">Expirado</span>' : ''}
                        </div>
                    </div>
                    <p>${announcement.body}</p>
                    <div class="card-meta">
                        <small>Creado: ${formatDate(announcement.createdAt)}</small>
                        <small>${expiresAtText}</small>
                    </div>
                    <div class="card-actions">
                        <button class="primary edit-btn" data-id="${announcement._id}">Editar</button>
                        <button class="danger delete-btn" data-id="${announcement._id}">Eliminar</button>
                    </div>
                `;
                
                container.appendChild(card);
            });
            
            // Add event listeners properly
            document.querySelectorAll('#announcements-list .edit-btn').forEach(button => {
                button.addEventListener('click', () => {
                    editAnnouncement(button.dataset.id);
                });
            });
            
            document.querySelectorAll('#announcements-list .delete-btn').forEach(button => {
                button.addEventListener('click', () => {
                    deleteAnnouncement(button.dataset.id);
                });
            });
        } catch (error) {
            console.error('Error loading announcements:', error);
            document.getElementById('announcements-list').innerHTML = '<p class="error">Error al cargar los anuncios.</p>';
        }
    }

    async function editAnnouncement(id) {
        // Debug log to ensure we have the ID
        console.log('Editing announcement with ID:', id);
        
        // Check if ID exists
        if (!id) {
            showToast('Error: ID de anuncio no proporcionado', true);
            return;
        }
        
        try {
            const response = await makeApiRequest(`/admin/announcements/${id}`);
            const announcement = response.data;
            
            if (announcement) {
                // Fill form fields
                document.getElementById('announcement-title').value = announcement.title;
                document.getElementById('announcement-body').value = announcement.body;
                
                // Handle date
                if (announcement.expiresAt) {
                    // Format date for datetime-local input
                    const expiryDate = new Date(announcement.expiresAt);
                    document.getElementById('announcement-date').value = expiryDate.toISOString().slice(0, 16);
                } else {
                    document.getElementById('announcement-date').value = '';
                }
                
                document.getElementById('announcement-pinned').checked = announcement.isPinned;
                
                // Update submit button
                const submitBtn = document.querySelector('#announcement-form button[type="submit"]');
                submitBtn.textContent = 'Actualizar Anuncio';
                submitBtn.dataset.id = id;
                
                // Scroll to form
                document.getElementById('announcement-form').scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error) {
            console.error('Error loading announcement:', error);
            showToast('Error al cargar el anuncio', true);
        }
    }

    /**
     * Fix the delete announcement function to properly handle ID
     * @param {string} id - Announcement ID
     */
    async function deleteAnnouncement(id) {
        // Debug log to ensure we have the ID
        console.log('Deleting announcement with ID:', id);
        
        // Check if ID exists
        if (!id) {
            showToast('Error: ID de anuncio no proporcionado', true);
            return;
        }
        
        confirmAction('¿Está seguro de que desea eliminar este anuncio?', async () => {
            try {
                const response = await makeApiRequest(`/admin/announcements/${id}`, 'DELETE');
                
                if (response.success) {
                    showToast('Anuncio eliminado correctamente');
                    loadAnnouncements();
                    updateDashboardStats();
                } else {
                    throw new Error(response.message || 'Error al eliminar el anuncio');
                }
            } catch (error) {
                console.error('Error deleting announcement:', error);
                showToast(error.message || 'Error al eliminar el anuncio', true);
            }
        });
    }

    // =============================================
    // REFLECTIONS SECTION
    // =============================================

    /**
     * Handle reflection form submission
     * @param {Event} e - Form submit event
     */
    async function handleReflectionSubmit(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;

        console.log({
            info : "handleReflectionSubmit",
            form : form,
            submitBtn : submitBtn,
            originalText : originalText
        });
        
        try {
            submitBtn.textContent = 'Guardando...';
            submitBtn.disabled = true;
            
            const title = document.getElementById('reflection-title').value;
            const category = document.getElementById('reflection-category').value;
            const body = document.getElementById('reflection-body').value;
            const tags = document.getElementById('reflection-tags').value;
            
            // Get image URLs (up to 3)
            const images = [];
            for (let i = 1; i <= 3; i++) {
                const imageUrl = document.getElementById(`reflection-image${i}`).value.trim();
                if (imageUrl) images.push(imageUrl);
            }
            
            const bodyFormat = document.querySelector('input[name="bodyFormat"]:checked').value;
            const isPublished = document.getElementById('reflection-published').checked;
            const isPinned = document.getElementById('reflection-pinned').checked;
            
            const reflectionData = {
                title,
                category,
                body,
                tags: tags.split(',').map(tag => tag.trim()).filter(tag => tag),
                images,
                bodyFormat,
                isPublished,
                isPinned
            };
            
            const isUpdate = submitBtn.dataset.id;
            let response;
            
            if (isUpdate) {
                response = await makeApiRequest(`/admin/reflections/${isUpdate}`, 'PUT', reflectionData);
            } else {
                response = await makeApiRequest('/admin/reflections', 'POST', reflectionData);
            }
            
            if (response.success) {
                // Reset form
                form.reset();
                
                // Reset update state
                if (isUpdate) {
                    submitBtn.textContent = originalText;
                    submitBtn.removeAttribute('data-id');
                }
                
                // Show success message
                showToast(isUpdate ? 'Reflexión actualizada correctamente' : 'Reflexión creada correctamente');
                
                // Reload reflections
                loadReflections();
                
                // Update dashboard
                updateDashboardStats();
                
                // Reset unsaved changes flag
                hasUnsavedChanges = false;
            } else {
                throw new Error(response.message || 'Error en la operación');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast(error.message || 'Error al guardar la reflexión', true);
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    /**
     * Load and display reflections
     * @param {string} searchTerm - Optional search term to filter reflections
     */
    async function loadReflections(searchTerm = '') {
        try {
            const container = document.getElementById('reflections-list');
            if (!container) return;
            
            container.innerHTML = '<div class="loading">Cargando reflexiones...</div>';
            
            const response = await makeApiRequest('/admin/reflections');
            let reflections = response.data;
            
            container.innerHTML = '';
            
            if (!reflections || reflections.length === 0) {
                container.innerHTML = '<p class="no-data">No hay reflexiones disponibles.</p>';
                return;
            }

            // Filter if search term exists
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                reflections = reflections.filter(r => 
                    r.title.toLowerCase().includes(term) || 
                    r.body.toLowerCase().includes(term) ||
                    r.category.toLowerCase().includes(term) ||
                    r.tags.some(tag => tag.toLowerCase().includes(term))
                );
                
                if (reflections.length === 0) {
                    container.innerHTML = '<p class="no-data">No se encontraron reflexiones que coincidan con la búsqueda.</p>';
                    return;
                }
            }
            
            // Sort reflections: first pinned, then by creation date (newest first)
            reflections.sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            // Create cards for each reflection
            reflections.forEach(reflection => {
                const previewText = reflection.body.length > 200 
                    ? reflection.body.substring(0, 200) + '...' 
                    : reflection.body;
                
                const card = document.createElement('div');
                card.className = 'card';
                card.dataset.id = reflection._id;
                
                if (reflection.isPinned) {
                    card.classList.add('pinned');
                }
                
                if (!reflection.isPublished) {
                    card.classList.add('unpublished');
                }
                
                card.innerHTML = `
                    <div class="card-header">
                        <h3>${reflection.title}</h3>
                        <div class="card-badges">
                            <span class="badge category">${reflection.category}</span>
                            ${reflection.isPinned ? '<span class="badge">Destacado</span>' : ''}
                            ${!reflection.isPublished ? '<span class="badge unpublished">Borrador</span>' : ''}
                        </div>
                    </div>
                    <p>${previewText}</p>
                    <div class="tags">
                        ${reflection.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                    </div>
                    <div class="card-meta">
                        <small>Creado: ${formatDate(reflection.createdAt)}</small>
                        ${reflection.images.length > 0 ? `<small>Imágenes: ${reflection.images.length}</small>` : ''}
                    </div>
                    <div class="card-actions">
                        <button class="primary" onclick="editReflection('${reflection._id}')">Editar</button>
                        <button class="danger" onclick="deleteReflection('${reflection._id}')">Eliminar</button>
                    </div>
                `;
                
                container.appendChild(card);
            });
            
            // Add event listeners
            document.querySelectorAll('#reflections-list button').forEach(button => {
                if (button.textContent === 'Editar') {
                    button.addEventListener('click', () => {
                        editReflection(button.closest('.card').dataset.id);
                    });
                } else if (button.textContent === 'Eliminar') {
                    button.addEventListener('click', () => {
                        deleteReflection(button.closest('.card').dataset.id);
                    });
                }
            });
        } catch (error) {
            console.error('Error loading reflections:', error);
            document.getElementById('reflections-list').innerHTML = '<p class="error">Error al cargar las reflexiones.</p>';
        }
    }

    /**
     * Edit a reflection
     * @param {string} id - Reflection ID
     */
    async function editReflection(id) {
        try {
            const response = await makeApiRequest(`/admin/reflections/${id}`);
            const reflection = response.data;
            
            if (reflection) {
                // Fill form fields
                document.getElementById('reflection-title').value = reflection.title;
                document.getElementById('reflection-category').value = reflection.category;
                document.getElementById('reflection-body').value = reflection.body;
                document.getElementById('reflection-tags').value = reflection.tags.join(', ');
                
                // Fill image URLs
                for (let i = 1; i <= 3; i++) {
                    const imageField = document.getElementById(`reflection-image${i}`);
                    imageField.value = reflection.images[i-1] || '';
                }
                
                // Set body format
                document.querySelector(`input[name="bodyFormat"][value="${reflection.bodyFormat}"]`).checked = true;
                
                // Set checkboxes
                document.getElementById('reflection-published').checked = reflection.isPublished;
                document.getElementById('reflection-pinned').checked = reflection.isPinned;
                
                // Update submit button
                const submitBtn = document.querySelector('#reflection-form button[type="submit"]');
                submitBtn.textContent = 'Actualizar Reflexión';
                submitBtn.dataset.id = id;
                
                // Scroll to form
                document.getElementById('reflection-form').scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error) {
            console.error('Error loading reflection:', error);
            showToast('Error al cargar la reflexión', true);
        }
    }

    /**
     * Delete a reflection
     * @param {string} id - Reflection ID
     */
    async function deleteReflection(id) {
        confirmAction('¿Está seguro de que desea eliminar esta reflexión?', async () => {
            try {
                const response = await makeApiRequest(`/admin/reflections/${id}`, 'DELETE');
                
                if (response.success) {
                    showToast('Reflexión eliminada correctamente');
                    loadReflections();
                    updateDashboardStats();
                } else {
                    throw new Error(response.message || 'Error al eliminar la reflexión');
                }
            } catch (error) {
                console.error('Error deleting reflection:', error);
                showToast(error.message || 'Error al eliminar la reflexión', true);
            }
        });
    }

    // =============================================
    // EVENTS SECTION
    // =============================================

    /**
     * Handle event form submission
     * @param {Event} e - Form submit event
     */
    async function handleEventSubmit(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        
        try {
            submitBtn.textContent = 'Guardando...';
            submitBtn.disabled = true;
            
            const title = document.getElementById('event-title').value;
            const eventType = document.getElementById('event-type').value;
            const date = document.getElementById('event-date').value;
            const time = document.getElementById('event-time').value;
            const location = document.getElementById('event-location').value;
            const description = document.getElementById('event-description').value;
            const image = document.getElementById('event-image').value.trim();
            const registrationUrl = document.getElementById('event-registration').value.trim();
            const registrationDeadline = document.getElementById('event-deadline').value;
            const capacity = document.getElementById('event-capacity').value;
            const isFeatured = document.getElementById('event-featured').checked;
            
            const eventData = {
                title,
                eventType,
                date,
                time,
                location,
                description,
                image,
                registrationUrl,
                registrationDeadline: registrationDeadline ? new Date(registrationDeadline).toISOString() : null,
                capacity: capacity ? parseInt(capacity) : null,
                isFeatured
            };
            
            const isUpdate = submitBtn.dataset.id;
            let response;
            
            if (isUpdate) {
                response = await makeApiRequest(`/admin/events/${isUpdate}`, 'PUT', eventData);
            } else {
                response = await makeApiRequest('/admin/events', 'POST', eventData);
            }
            
            if (response.success) {
                // Reset form
                form.reset();
                
                // Reset update state
                if (isUpdate) {
                    submitBtn.textContent = originalText;
                    submitBtn.removeAttribute('data-id');
                }
                
                // Show success message
                showToast(isUpdate ? 'Evento actualizado correctamente' : 'Evento creado correctamente');
                
                // Reload events
                loadEvents();
                
                // Update dashboard
                updateDashboardStats();
                
                // Reset unsaved changes flag
                hasUnsavedChanges = false;
            } else {
                throw new Error(response.message || 'Error en la operación');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast(error.message || 'Error al guardar el evento', true);
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    /**
     * Load and display events
     * @param {string} searchTerm - Optional search term to filter events
     */
    async function loadEvents(searchTerm = '') {
        try {
            const upcomingContainer = document.getElementById('events-list');
            const pastContainer = document.getElementById('past-events-list');
            
            if (!upcomingContainer || !pastContainer) return;
            
            upcomingContainer.innerHTML = '<div class="loading">Cargando eventos próximos...</div>';
            pastContainer.innerHTML = '<div class="loading">Cargando eventos pasados...</div>';
            
            const response = await makeApiRequest('/admin/events');
            let events = response.data;
            
            upcomingContainer.innerHTML = '';
            pastContainer.innerHTML = '';
            
            if (!events || events.length === 0) {
                upcomingContainer.innerHTML = '<p class="no-data">No hay eventos disponibles.</p>';
                pastContainer.innerHTML = '<p class="no-data">No hay eventos pasados.</p>';
                return;
            }

            // Filter if search term exists
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                events = events.filter(e => 
                    e.title.toLowerCase().includes(term) || 
                    e.description.toLowerCase().includes(term) ||
                    e.location.toLowerCase().includes(term) ||
                    e.eventType.toLowerCase().includes(term)
                );
                
                if (events.length === 0) {
                    upcomingContainer.innerHTML = '<p class="no-data">No se encontraron eventos que coincidan con la búsqueda.</p>';
                    pastContainer.innerHTML = '<p class="no-data">No se encontraron eventos pasados que coincidan con la búsqueda.</p>';
                    return;
                }
            }
            
            // Split into upcoming and past events
            const now = new Date();
            const upcomingEvents = events.filter(e => new Date(e.date) >= now);
            const pastEvents = events.filter(e => new Date(e.date) < now);
            
            // Sort upcoming events by date (nearest first)
            upcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
            
            // Sort past events by date (most recent first)
            pastEvents.sort((a, b) => new Date(b.date) - new Date(a.date));
            
            // Create cards for upcoming events
            if (upcomingEvents.length === 0) {
                upcomingContainer.innerHTML = '<p class="no-data">No hay eventos próximos programados.</p>';
            } else {
                upcomingEvents.forEach(event => createEventCard(event, upcomingContainer));
            }
            
            // Create cards for past events
            if (pastEvents.length === 0) {
                pastContainer.innerHTML = '<p class="no-data">No hay eventos pasados.</p>';
            } else {
                pastEvents.forEach(event => createEventCard(event, pastContainer, true));
            }
            
            // Add event listeners for both containers
            document.querySelectorAll('#events-list button, #past-events-list button').forEach(button => {
                if (button.textContent === 'Editar') {
                    button.addEventListener('click', () => {
                        editEvent(button.closest('.card').dataset.id);
                    });
                } else if (button.textContent === 'Eliminar') {
                    button.addEventListener('click', () => {
                        deleteEvent(button.closest('.card').dataset.id);
                    });
                }
            });
        } catch (error) {
            console.error('Error loading events:', error);
            document.getElementById('events-list').innerHTML = '<p class="error">Error al cargar los eventos.</p>';
            document.getElementById('past-events-list').innerHTML = '<p class="error">Error al cargar los eventos pasados.</p>';
        }
    }

    /**
     * Create event card
     * @param {object} event - Event data
     * @param {HTMLElement} container - Container element
     * @param {boolean} isPast - Whether this is a past event
     */
    function createEventCard(event, container, isPast = false) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.id = event._id;
        
        if (event.isFeatured) {
            card.classList.add('featured');
        }
        
        if (isPast) {
            card.classList.add('past');
        }
        
        const eventDate = new Date(event.date);
        const formattedDate = eventDate.toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        card.innerHTML = `
            <div class="card-header">
                <h3>${event.title}</h3>
                <div class="card-badges">
                    <span class="badge category">${event.eventType}</span>
                    ${event.isFeatured ? '<span class="badge">Destacado</span>' : ''}
                    ${isPast ? '<span class="badge past">Pasado</span>' : ''}
                </div>
            </div>
            <div class="event-details">
                <div class="event-date">
                    <i class="fas fa-calendar"></i> ${formattedDate}
                    ${event.time ? `<span class="event-time"><i class="fas fa-clock"></i> ${event.time}</span>` : ''}
                </div>
                <div class="event-location">
                    <i class="fas fa-map-marker-alt"></i> ${event.location}
                </div>
            </div>
            <p>${event.description.length > 150 ? event.description.substring(0, 150) + '...' : event.description}</p>
            <div class="card-meta">
                ${event.image ? '<small><i class="fas fa-image"></i> Tiene imagen</small>' : ''}
                ${event.registrationUrl ? '<small><i class="fas fa-link"></i> URL de inscripción</small>' : ''}
                ${event.capacity ? `<small><i class="fas fa-users"></i> Capacidad: ${event.capacity}</small>` : ''}
            </div>
            <div class="card-actions">
                <button class="primary" onclick="editEvent('${event._id}')">Editar</button>
                <button class="danger" onclick="deleteEvent('${event._id}')">Eliminar</button>
            </div>
        `;
        
        container.appendChild(card);
    }

    /**
     * Edit an event
     * @param {string} id - Event ID
     */
    async function editEvent(id) {
        try {
            const response = await makeApiRequest(`/admin/events/${id}`);
            const event = response.data;
            
            if (event) {
                // Fill form fields
                document.getElementById('event-title').value = event.title;
                document.getElementById('event-type').value = event.eventType;
                
                // Format date for date input
                const eventDate = new Date(event.date);
                document.getElementById('event-date').value = eventDate.toISOString().split('T')[0];
                
                document.getElementById('event-time').value = event.time || '';
                document.getElementById('event-location').value = event.location;
                document.getElementById('event-description').value = event.description;
                document.getElementById('event-image').value = event.image || '';
                document.getElementById('event-registration').value = event.registrationUrl || '';
                
                // Format deadline date for date input
                if (event.registrationDeadline) {
                    const deadlineDate = new Date(event.registrationDeadline);
                    document.getElementById('event-deadline').value = deadlineDate.toISOString().split('T')[0];
                } else {
                    document.getElementById('event-deadline').value = '';
                }
                
                document.getElementById('event-capacity').value = event.capacity || '';
                document.getElementById('event-featured').checked = event.isFeatured;
                
                // Update submit button
                const submitBtn = document.querySelector('#event-form button[type="submit"]');
                submitBtn.textContent = 'Actualizar Evento';
                submitBtn.dataset.id = id;
                
                // Scroll to form
                document.getElementById('event-form').scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error) {
            console.error('Error loading event:', error);
            showToast('Error al cargar el evento', true);
        }
    }

    /**
     * Delete an event
     * @param {string} id - Event ID
     */
    async function deleteEvent(id) {
        confirmAction('¿Está seguro de que desea eliminar este evento?', async () => {
            try {
                const response = await makeApiRequest(`/admin/events/${id}`, 'DELETE');
                
                if (response.success) {
                    showToast('Evento eliminado correctamente');
                    loadEvents();
                    updateDashboardStats();
                } else {
                    throw new Error(response.message || 'Error al eliminar el evento');
                }
            } catch (error) {
                console.error('Error deleting event:', error);
                showToast(error.message || 'Error al eliminar el evento', true);
            }
        });
    }

    // =============================================
    // TESTIMONIALS SECTION
    // =============================================

    /**
     * Load and display testimonials
     * @param {string} searchTerm - Optional search term to filter testimonials
     */
    async function loadTestimonials(searchTerm = '') {
        try {
            const container = document.getElementById('testimonials-list');
            if (!container) return;
            
            container.innerHTML = '<div class="loading">Cargando testimonios...</div>';
            
            const response = await makeApiRequest('/admin/testimonials');
            let testimonials = response.data;
            
            container.innerHTML = '';
            
            if (!testimonials || testimonials.length === 0) {
                container.innerHTML = '<p class="no-data">No hay testimonios disponibles.</p>';
                return;
            }

            // Filter if search term exists
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                testimonials = testimonials.filter(t => 
                    t.title.toLowerCase().includes(term) || 
                    t.body.toLowerCase().includes(term) ||
                    (t.author && t.author.firstName && t.author.firstName.toLowerCase().includes(term)) ||
                    (t.author && t.author.lastName && t.author.lastName.toLowerCase().includes(term)) ||
                    (t.authorName && t.authorName.toLowerCase().includes(term))
                );
                
                if (testimonials.length === 0) {
                    container.innerHTML = '<p class="no-data">No se encontraron testimonios que coincidan con la búsqueda.</p>';
                    return;
                }
            }
            
// Sort testimonials: first featured, then by creation date (newest first)
testimonials.sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
});

// Create cards for each testimonial
testimonials.forEach(testimonial => {
    const previewText = testimonial.body.length > 150 
        ? testimonial.body.substring(0, 150) + '...' 
        : testimonial.body;
    
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = testimonial._id;
    
    if (testimonial.isFeatured) {
        card.classList.add('featured');
    }
    
    if (!testimonial.isPublished) {
        card.classList.add('unpublished');
    }
    
    // Get author name
    let authorName = testimonial.authorName || 'Anónimo';
    if (testimonial.author && testimonial.author.firstName) {
        authorName = `${testimonial.author.firstName} ${testimonial.author.lastName || ''}`;
    }
    
    card.innerHTML = `
        <div class="card-header">
            <h3>${testimonial.title}</h3>
            <div class="card-badges">
                ${testimonial.isFeatured ? '<span class="badge">Destacado</span>' : ''}
                ${!testimonial.isPublished ? '<span class="badge unpublished">Borrador</span>' : ''}
            </div>
        </div>
        <div class="testimonial-author">
            <i class="fas fa-user-circle"></i> ${authorName}
        </div>
        <p>${previewText}</p>
        <div class="card-meta">
            <small>Creado: ${formatDate(testimonial.createdAt)}</small>
            ${testimonial.image ? '<small><i class="fas fa-image"></i> Tiene imagen</small>' : ''}
        </div>
        <div class="card-actions">
            <button class="primary" onclick="editTestimonial('${testimonial._id}')">Editar</button>
            <button class="danger" onclick="deleteTestimonial('${testimonial._id}')">Eliminar</button>
        </div>
    `;
    
    container.appendChild(card);
});

// Add event listeners
document.querySelectorAll('#testimonials-list button').forEach(button => {
    if (button.textContent === 'Editar') {
        button.addEventListener('click', () => {
            editTestimonial(button.closest('.card').dataset.id);
        });
    } else if (button.textContent === 'Eliminar') {
        button.addEventListener('click', () => {
            deleteTestimonial(button.closest('.card').dataset.id);
        });
    }
});
} catch (error) {
console.error('Error loading testimonials:', error);
document.getElementById('testimonials-list').innerHTML = '<p class="error">Error al cargar los testimonios.</p>';
}
}

/**
* Handle testimonial form submission
* @param {Event} e - Form submit event
*/
async function handleTestimonialSubmit(e) {
e.preventDefault();
const form = e.target;
const submitBtn = form.querySelector('button[type="submit"]');
const originalText = submitBtn.textContent;

try {
submitBtn.textContent = 'Guardando...';
submitBtn.disabled = true;

const userId = document.getElementById('testimonial-author').value;
const authorName = document.getElementById('testimonial-author-manual').value.trim();
const title = document.getElementById('testimonial-title').value;
const body = document.getElementById('testimonial-body').value;
const image = document.getElementById('testimonial-image').value.trim();
const isPublished = document.getElementById('testimonial-published').checked;
const isFeatured = document.getElementById('testimonial-featured').checked;

const testimonialData = {
    title,
    body,
    image,
    isPublished,
    isFeatured
};

// Set either author ID or manual name
if (userId) {
    testimonialData.author = userId;
} else if (authorName) {
    testimonialData.authorName = authorName;
}

const isUpdate = submitBtn.dataset.id;
let response;

if (isUpdate) {
    response = await makeApiRequest(`/admin/testimonials/${isUpdate}`, 'PUT', testimonialData);
} else {
    response = await makeApiRequest('/admin/testimonials', 'POST', testimonialData);
}

if (response.success) {
    // Reset form
    form.reset();
    
    // Reset update state
    if (isUpdate) {
        submitBtn.textContent = originalText;
        submitBtn.removeAttribute('data-id');
    }
    
    // Show success message
    showToast(isUpdate ? 'Testimonio actualizado correctamente' : 'Testimonio creado correctamente');
    
    // Reload testimonials
    loadTestimonials();
    
    // Update dashboard
    updateDashboardStats();
    
    // Reset unsaved changes flag
    hasUnsavedChanges = false;
} else {
    throw new Error(response.message || 'Error en la operación');
}
} catch (error) {
console.error('Error:', error);
showToast(error.message || 'Error al guardar el testimonio', true);
} finally {
submitBtn.textContent = originalText;
submitBtn.disabled = false;
}
}

/**
* Edit a testimonial
* @param {string} id - Testimonial ID
*/
async function editTestimonial(id) {
try {
const response = await makeApiRequest(`/admin/testimonials/${id}`);
const testimonial = response.data;

if (testimonial) {
    // Fill form fields
    document.getElementById('testimonial-title').value = testimonial.title;
    document.getElementById('testimonial-body').value = testimonial.body;
    document.getElementById('testimonial-image').value = testimonial.image || '';
    
    // Set author field
    if (testimonial.author && testimonial.author._id) {
        document.getElementById('testimonial-author').value = testimonial.author._id;
        document.getElementById('testimonial-author-manual').value = '';
    } else {
        document.getElementById('testimonial-author').value = '';
        document.getElementById('testimonial-author-manual').value = testimonial.authorName || '';
    }
    
    // Set checkboxes
    document.getElementById('testimonial-published').checked = testimonial.isPublished;
    document.getElementById('testimonial-featured').checked = testimonial.isFeatured;
    
    // Update submit button
    const submitBtn = document.querySelector('#testimonial-form button[type="submit"]');
    submitBtn.textContent = 'Actualizar Testimonio';
    submitBtn.dataset.id = id;
    
    // Scroll to form
    document.getElementById('testimonial-form').scrollIntoView({ behavior: 'smooth' });
}
} catch (error) {
console.error('Error loading testimonial:', error);
showToast('Error al cargar el testimonio', true);
}
}

/**
* Delete a testimonial
* @param {string} id - Testimonial ID
*/
async function deleteTestimonial(id) {
confirmAction('¿Está seguro de que desea eliminar este testimonio?', async () => {
try {
    const response = await makeApiRequest(`/admin/testimonials/${id}`, 'DELETE');
    
    if (response.success) {
        showToast('Testimonio eliminado correctamente');
        loadTestimonials();
        updateDashboardStats();
    } else {
        throw new Error(response.message || 'Error al eliminar el testimonio');
    }
} catch (error) {
    console.error('Error deleting testimonial:', error);
    showToast(error.message || 'Error al eliminar el testimonio', true);
}
});
}

// =============================================
// COMMENTS MANAGEMENT
// =============================================

/**
* Load pending comments
*/
async function loadPendingComments() {
try {
const container = document.getElementById('pending-comments-list');
if (!container) return;

container.innerHTML = '<div class="loading">Cargando comentarios pendientes...</div>';

const response = await makeApiRequest('/comments/pending');
const comments = response.data;

container.innerHTML = '';

if (!comments || comments.length === 0) {
    container.innerHTML = '<p class="no-data">No hay comentarios pendientes de aprobación.</p>';
    return;
}

// Sort comments by creation date (newest first)
comments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

comments.forEach(comment => {
    createCommentItem(comment, container, true);
});
} catch (error) {
console.error('Error loading pending comments:', error);
document.getElementById('pending-comments-list').innerHTML = '<p class="error">Error al cargar los comentarios pendientes.</p>';
}
}

/**
* Load approved comments
* @param {string} searchTerm - Optional search term to filter comments
*/
async function loadApprovedComments(searchTerm = '') {
try {
const container = document.getElementById('approved-comments-list');
if (!container) return;

container.innerHTML = '<div class="loading">Cargando comentarios aprobados...</div>';

const response = await makeApiRequest('/comments/approved');
let comments = response.data;

container.innerHTML = '';

if (!comments || comments.length === 0) {
    container.innerHTML = '<p class="no-data">No hay comentarios aprobados.</p>';
    return;
}

// Filter if search term exists
if (searchTerm) {
    const term = searchTerm.toLowerCase();
    comments = comments.filter(c => 
        c.body.toLowerCase().includes(term) ||
        (c.author && c.author.firstName && c.author.firstName.toLowerCase().includes(term)) ||
        (c.author && c.author.lastName && c.author.lastName.toLowerCase().includes(term))
    );
    
    if (comments.length === 0) {
        container.innerHTML = '<p class="no-data">No se encontraron comentarios que coincidan con la búsqueda.</p>';
        return;
    }
}

// Sort comments by creation date (newest first)
comments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

comments.forEach(comment => {
    createCommentItem(comment, container);
});
} catch (error) {
console.error('Error loading approved comments:', error);
document.getElementById('approved-comments-list').innerHTML = '<p class="error">Error al cargar los comentarios aprobados.</p>';
}
}

/**
* Load all comments
* @param {string} searchTerm - Optional search term to filter comments
*/
async function loadAllComments(searchTerm = '') {
try {
const container = document.getElementById('all-comments-list');
if (!container) return;

container.innerHTML = '<div class="loading">Cargando todos los comentarios...</div>';

const response = await makeApiRequest('/comments/all');
let comments = response.data;

container.innerHTML = '';

if (!comments || comments.length === 0) {
    container.innerHTML = '<p class="no-data">No hay comentarios.</p>';
    return;
}

// Filter if search term exists
if (searchTerm) {
    const term = searchTerm.toLowerCase();
    comments = comments.filter(c => 
        c.body.toLowerCase().includes(term) ||
        (c.author && c.author.firstName && c.author.firstName.toLowerCase().includes(term)) ||
        (c.author && c.author.lastName && c.author.lastName.toLowerCase().includes(term))
    );
    
    if (comments.length === 0) {
        container.innerHTML = '<p class="no-data">No se encontraron comentarios que coincidan con la búsqueda.</p>';
        return;
    }
}

// Sort comments by creation date (newest first)
comments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

comments.forEach(comment => {
    createCommentItem(comment, container);
});
} catch (error) {
console.error('Error loading all comments:', error);
document.getElementById('all-comments-list').innerHTML = '<p class="error">Error al cargar los comentarios.</p>';
}
}

/**
* Create comment item
* @param {object} comment - Comment data
* @param {HTMLElement} container - Container element
* @param {boolean} isPending - Whether this is a pending comment
*/
function createCommentItem(comment, container, isPending = false) {
const commentItem = document.createElement('div');
commentItem.className = 'comment-item';
commentItem.dataset.id = comment._id;

if (isPending) {
commentItem.classList.add('pending');
}

// Get author name
let authorName = 'Usuario anónimo';
if (comment.author && comment.author.firstName) {
authorName = `${comment.author.firstName} ${comment.author.lastName || ''}`;
}

// Get content type and title
let contentType = '';
let contentTitle = '';

switch (comment.contentType) {
case 'Reflection':
    contentType = 'Reflexión';
    break;
case 'Announcement':
    contentType = 'Anuncio';
    break;
case 'Event':
    contentType = 'Evento';
    break;
case 'Testimonial':
    contentType = 'Testimonio';
    break;
default:
    contentType = comment.contentType;
}

commentItem.innerHTML = `
<div class="comment-meta">
    <div class="comment-author">${authorName}</div>
    <div class="comment-date">${formatDate(comment.createdAt)}</div>
</div>
<div class="comment-content">${comment.body}</div>
<div class="comment-source">
    En: ${contentType} "${comment.contentTitle || 'Sin título'}"
</div>
<div class="comment-actions">
    ${isPending ? `
        <button class="success approve-comment" data-id="${comment._id}">Aprobar</button>
    ` : ''}
    <button class="danger delete-comment" data-id="${comment._id}">Eliminar</button>
</div>
`;

container.appendChild(commentItem);

// Add event listeners
if (isPending) {
commentItem.querySelector('.approve-comment').addEventListener('click', () => {
    approveComment(comment._id);
});
}

commentItem.querySelector('.delete-comment').addEventListener('click', () => {
deleteComment(comment._id);
});
}

/**
* Approve a comment
* @param {string} id - Comment ID
*/
async function approveComment(id) {
try {
const response = await makeApiRequest(`/comments/${id}/approve`, 'PUT');

if (response.success) {
    showToast('Comentario aprobado correctamente');
    
    // Remove from pending list
    const commentItem = document.querySelector(`#pending-comments-list .comment-item[data-id="${id}"]`);
    if (commentItem) {
        commentItem.remove();
    }
    
    // Check if pending list is empty
    const pendingList = document.getElementById('pending-comments-list');
    if (pendingList && pendingList.children.length === 0) {
        pendingList.innerHTML = '<p class="no-data">No hay comentarios pendientes de aprobación.</p>';
    }
    
    // Reload other tabs if active
    const approvedTab = document.getElementById('approved-comments-tab');
    const allTab = document.getElementById('all-comments-tab');
    
    if (approvedTab.classList.contains('active')) {
        loadApprovedComments();
    } else if (allTab.classList.contains('active')) {
        loadAllComments();
    }
    
    // Update dashboard stats
    updateDashboardStats();
} else {
    throw new Error(response.message || 'Error al aprobar el comentario');
}
} catch (error) {
console.error('Error approving comment:', error);
showToast(error.message || 'Error al aprobar el comentario', true);
}
}

/**
* Delete a comment
* @param {string} id - Comment ID
*/
async function deleteComment(id) {
confirmAction('¿Está seguro de que desea eliminar este comentario?', async () => {
try {
    const response = await makeApiRequest(`/comments/${id}`, 'DELETE');
    
    if (response.success) {
        showToast('Comentario eliminado correctamente');
        
        // Remove from all lists
        document.querySelectorAll(`.comment-item[data-id="${id}"]`).forEach(item => {
            item.remove();
        });
        
        // Check if lists are empty
        const pendingList = document.getElementById('pending-comments-list');
        const approvedList = document.getElementById('approved-comments-list');
        const allList = document.getElementById('all-comments-list');
        
        if (pendingList && pendingList.children.length === 0) {
            pendingList.innerHTML = '<p class="no-data">No hay comentarios pendientes de aprobación.</p>';
        }
        
        if (approvedList && approvedList.children.length === 0) {
            approvedList.innerHTML = '<p class="no-data">No hay comentarios aprobados.</p>';
        }
        
        if (allList && allList.children.length === 0) {
            allList.innerHTML = '<p class="no-data">No hay comentarios.</p>';
        }
        
        // Update dashboard stats
        updateDashboardStats();
    } else {
        throw new Error(response.message || 'Error al eliminar el comentario');
    }
} catch (error) {
    console.error('Error deleting comment:', error);
    showToast(error.message || 'Error al eliminar el comentario', true);
}
});
}

// =============================================
// EMAIL MANAGEMENT
// =============================================

/**
* Load and display email templates
*/
async function loadTemplates() {
try {
const templatesContainer = document.getElementById('templates-list');
const massTemplateSelect = document.getElementById('mass-email-template');
const singleTemplateSelect = document.getElementById('single-email-template');

if (!templatesContainer && !massTemplateSelect && !singleTemplateSelect) {
    return;
}

if (templatesContainer) {
    templatesContainer.innerHTML = '<div class="loading">Cargando plantillas...</div>';
}

const response = await makeApiRequest('/email/templates');
const templates = response.data;

// Update templates list
if (templatesContainer) {
    templatesContainer.innerHTML = '';
    
    if (!templates || templates.length === 0) {
        templatesContainer.innerHTML = '<p class="no-data">No hay plantillas disponibles.</p>';
    } else {
        templates.forEach(template => {
            const templateCard = document.createElement('div');
            templateCard.className = 'card template-card';
            templateCard.dataset.id = template._id;
            
            templateCard.innerHTML = `
                <div class="card-header">
                    <h3>${template.name}</h3>
                    <span class="badge">${template.category}</span>
                </div>
                <div class="template-content">
                    <p><strong>Asunto:</strong> ${template.subject}</p>
                    <p><strong>Variables:</strong> ${template.variables.join(', ') || 'Ninguna'}</p>
                </div>
                <div class="card-meta">
                    <small>Creado: ${formatDate(template.createdAt)}</small>
                </div>
                <div class="card-actions">
                    <button class="primary edit-template" data-id="${template._id}">Editar</button>
                    <button class="danger delete-template" data-id="${template._id}">Eliminar</button>
                </div>
            `;
            
            templatesContainer.appendChild(templateCard);
        });
        
        // Add event listeners
        document.querySelectorAll('.edit-template').forEach(button => {
            button.addEventListener('click', () => {
                editTemplate(button.dataset.id);
            });
        });
        
        document.querySelectorAll('.delete-template').forEach(button => {
            button.addEventListener('click', () => {
                deleteTemplate(button.dataset.id);
            });
        });
    }
}

// Update template selects
[massTemplateSelect, singleTemplateSelect].forEach(select => {
    if (select) {
        // Save current value
        const currentValue = select.value;
        
        // Clear options except first
        select.innerHTML = '<option value="">Seleccionar plantilla</option>';
        
        // Add template options
        if (templates && templates.length > 0) {
            templates.forEach(template => {
                const option = document.createElement('option');
                option.value = template._id;
                option.textContent = template.name;
                select.appendChild(option);
            });
            
            // Restore selected value if it still exists
            if (currentValue) {
                select.value = currentValue;
            }
        }
    }
});
} catch (error) {
console.error('Error loading templates:', error);

if (document.getElementById('templates-list')) {
    document.getElementById('templates-list').innerHTML = '<p class="error">Error al cargar las plantillas.</p>';
}

showToast('Error al cargar las plantillas', true);
}
}

/**
* Load email logs
*/
async function loadEmailLogs() {
try {
const logsContainer = document.getElementById('logs-list');
if (!logsContainer) return;

logsContainer.innerHTML = '<div class="loading">Cargando historial...</div>';

const response = await makeApiRequest('/email/logs');
const logs = response.data;

logsContainer.innerHTML = '';

if (!logs || logs.length === 0) {
    logsContainer.innerHTML = '<p class="no-data">No hay registros de correos enviados.</p>';
    return;
}

logs.forEach(log => {
    const logItem = document.createElement('div');
    logItem.className = 'log-item';
    
    let statusText = 'Desconocido';
    let statusClass = '';
    
    switch (log.status) {
        case 'sent':
            statusText = 'Enviado';
            statusClass = 'status-sent';
            break;
        case 'failed':
            statusText = 'Fallido';
            statusClass = 'status-failed';
            break;
        case 'partial':
            statusText = 'Envío parcial';
            statusClass = 'status-partial';
            break;
        case 'queued':
            statusText = 'En cola';
            statusClass = 'status-queued';
            break;
    }
    
    logItem.innerHTML = `
        <div class="log-header">
            <h4>${log.subject}</h4>
            <span class="log-date">${formatDate(log.sentAt)}</span>
        </div>
        <div class="log-details">
            <div class="log-recipients">
                <strong>Destinatarios:</strong> ${log.recipientCount} 
                ${log.recipientCount <= 3 ? `(${log.recipients.join(', ')})` : ''}
            </div>
            <div class="log-status">
                <strong>Estado:</strong> 
                <span class="${statusClass}">${statusText}</span>
            </div>
            ${log.template ? '<div class="log-template"><strong>Plantilla:</strong> Sí</div>' : ''}
        </div>
    `;
    
    logsContainer.appendChild(logItem);
});
} catch (error) {
console.error('Error loading email logs:', error);
document.getElementById('logs-list').innerHTML = '<p class="error">Error al cargar el historial de correos.</p>';
}
}

/**
* Handle email template form submission
* @param {Event} e - Form submit event
*/
async function handleTemplateSubmit(e) {
e.preventDefault();
const form = e.target;
const submitBtn = form.querySelector('button[type="submit"]');
const originalText = submitBtn.textContent;

try {
submitBtn.textContent = 'Guardando...';
submitBtn.disabled = true;

const templateId = document.getElementById('template-id').value;
const name = document.getElementById('template-name').value;
const category = document.getElementById('template-category').value;
const subject = document.getElementById('template-subject').value;
const body = document.getElementById('template-body').value;

// Extract variables from body
const variableRegex = /{([^{}]+)}/g;
const variables = [];
let match;

while ((match = variableRegex.exec(body)) !== null) {
    if (!variables.includes(match[1])) {
        variables.push(match[1]);
    }
}

const templateData = {
    name,
    category,
    subject,
    body,
    variables
};

let response;

if (templateId) {
    response = await makeApiRequest(`/email/templates/${templateId}`, 'PUT', templateData);
} else {
    response = await makeApiRequest('/email/templates', 'POST', templateData);
}

if (response.success) {
    // Hide form
    document.getElementById('template-form-container').style.display = 'none';
    
    // Reset form
    form.reset();
    document.getElementById('template-id').value = '';
    
    // Show success message
    showToast(templateId ? 'Plantilla actualizada correctamente' : 'Plantilla creada correctamente');
    
    // Reload templates
    loadTemplates();
    
    // Reset unsaved changes flag
    hasUnsavedChanges = false;
} else {
    throw new Error(response.message || 'Error en la operación');
}
} catch (error) {
console.error('Error:', error);
showToast(error.message || 'Error al guardar la plantilla', true);
} finally {
submitBtn.textContent = originalText;
submitBtn.disabled = false;
}
}

/**
* Edit email template
* @param {string} id - Template ID
*/
async function editTemplate(id) {
try {
const response = await makeApiRequest(`/email/templates/${id}`);
const template = response.data;

if (template) {
    // Fill form fields
    document.getElementById('template-form-title').textContent = 'Editar Plantilla';
    document.getElementById('template-id').value = template._id;
    document.getElementById('template-name').value = template.name;
    document.getElementById('template-category').value = template.category;
    document.getElementById('template-subject').value = template.subject;
    document.getElementById('template-body').value = template.body;
    
    // Show form
    document.getElementById('template-form-container').style.display = 'block';
    
    // Scroll to form
    document.getElementById('template-form-container').scrollIntoView({ behavior: 'smooth' });
}
} catch (error) {
console.error('Error loading template:', error);
showToast('Error al cargar la plantilla', true);
}
}

/**
* Delete email template
* @param {string} id - Template ID
*/
async function deleteTemplate(id) {
confirmAction('¿Está seguro de que desea eliminar esta plantilla?', async () => {
try {
    const response = await makeApiRequest(`/email/templates/${id}`, 'DELETE');
    
    if (response.success) {
        showToast('Plantilla eliminada correctamente');
        loadTemplates();
    } else {
        throw new Error(response.message || 'Error al eliminar la plantilla');
    }
} catch (error) {
    console.error('Error deleting template:', error);
    showToast(error.message || 'Error al eliminar la plantilla', true);
}
});
}

/**
* Handle mass email form submission
* @param {Event} e - Form submit event
*/
async function handleMassEmailSubmit(e) {
e.preventDefault();
const form = e.target;
const submitBtn = form.querySelector('button[type="submit"]');
const originalText = submitBtn.textContent;

try {
// Confirm before sending
confirmAction('¿Está seguro de que desea enviar este correo masivo?', async () => {
    try {
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;
        
        const filter = document.querySelector('input[name="filter"]:checked').value;
        const templateId = document.getElementById('mass-email-template').value;
        const subject = document.getElementById('mass-email-subject').value;
        const body = document.getElementById('mass-email-body').value;
        const personalize = document.getElementById('personalize').checked;
        
        const emailData = {
            filter,
            subject,
            body,
            templateId: templateId || null,
            personalize
        };
        
        const response = await makeApiRequest('/email/send/mass', 'POST', emailData);
        
        if (response.success) {
            // Show success message
            showToast(response.message || 'Correo masivo enviado correctamente');
            
            // Reset form for safety
            form.reset();
            
            // Reload email logs
            loadEmailLogs();
            
            // Reset unsaved changes flag
            hasUnsavedChanges = false;
        } else {
            throw new Error(response.message || 'Error al enviar el correo masivo');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al enviar el correo masivo', true);
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});
} catch (error) {
console.error('Error:', error);
showToast(error.message || 'Error al procesar la solicitud', true);
}
}

/**
* Handle single email form submission
* @param {Event} e - Form submit event
*/
async function handleSingleEmailSubmit(e) {
e.preventDefault();
const form = e.target;
const submitBtn = form.querySelector('button[type="submit"]');
const originalText = submitBtn.textContent;

try {
submitBtn.textContent = 'Enviando...';
submitBtn.disabled = true;

const userId = document.getElementById('single-email-user').value;
const templateId = document.getElementById('single-email-template').value;
const subject = document.getElementById('single-email-subject').value;
const body = document.getElementById('single-email-body').value;

const emailData = {
    userId,
    subject,
    body,
    templateId: templateId || null
};

const response = await makeApiRequest('/email/send/single', 'POST', emailData);

if (response.success) {
    // Show success message
    showToast('Correo enviado correctamente');
    
    // Reset form
    form.reset();
    
    // Reload email logs
    loadEmailLogs();
    
    // Reset unsaved changes flag
    hasUnsavedChanges = false;
} else {
    throw new Error(response.message || 'Error al enviar el correo');
}
} catch (error) {
console.error('Error:', error);
showToast(error.message || 'Error al enviar el correo', true);
} finally {
submitBtn.textContent = originalText;
submitBtn.disabled = false;
}
}

/**
* Load template content when selecting a template
* @param {string} templateId - Template ID
* @param {string} type - Email type (mass or single)
*/
async function loadTemplateContent(templateId, type) {
try {
if (!templateId) return;

const response = await makeApiRequest(`/email/templates/${templateId}`);
const template = response.data;

if (template) {
    if (type === 'mass') {
        document.getElementById('mass-email-subject').value = template.subject;
        document.getElementById('mass-email-body').value = template.body;
    } else {
        document.getElementById('single-email-subject').value = template.subject;
        document.getElementById('single-email-body').value = template.body;
    }
}
} catch (error) {
console.error('Error loading template content:', error);
showToast('Error al cargar el contenido de la plantilla', true);
}
}

// =============================================
// USERS MANAGEMENT
// =============================================

/**
* Load users for user management or select fields
* @param {string} selectId - Optional ID of select to populate testimonial-author
*/
async function loadUsers(selectId = null) {
  try {
    const response = await makeApiRequest('/admin/users');
    const users = response.data;

    if (selectId) {
      const select = document.getElementById(selectId);
      if (!select) return;

      // 🛑 Prevent duplicate population if already loaded
      if (select.options.length > 1) return;

      // 🧹 Clear existing options
      select.innerHTML = '<option value="">Seleccionar usuario</option>';

      users.forEach(user => {
        const option = document.createElement('option');
        option.value = user._id;
        option.textContent = `${user.firstName} ${user.lastName} (${user.email})`;
        select.appendChild(option);
      });
      return;
    }

    // You can load into a user list or table below if needed
  } catch (err) {
    console.error("Error loading users:", err);
  }
}

/**
* Create user row
* @param {object} user - User data
* @returns {HTMLElement} User row element
*/
function createUserRow(user) {
const row = document.createElement('div');
row.className = 'user-row';
row.dataset.id = user._id;

// Format creation date
const createdDate = formatDate(user.createdAt);

// Determine if user is a member
const isMember = user.isMember === 'yes' ? 'Sí' : 'No';

row.innerHTML = `
<div class="user-info">
    <strong>${user.firstName} ${user.lastName}</strong>
    <div class="user-email">${user.email}</div>
    <div class="user-details">
        <span>${user.church} | Miembro: ${isMember}</span>
        <span>Creado: ${createdDate}</span>
    </div>
</div>
<div class="user-role">
    <select class="user-role-select" data-id="${user._id}">
        <option value="user" ${user.role === 'user' ? 'selected' : ''}>Usuario</option>
        <option value="moderator" ${user.role === 'moderator' ? 'selected' : ''}>Moderador</option>
        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrador</option>
    </select>
</div>
<div class="user-status">
    <span class="status-badge ${user.isActive ? '' : 'inactive'}">
        ${user.isActive ? 'Activo' : 'Inactivo'}
    </span>
</div>
<div class="user-actions">
    <button class="toggle-user-status ${user.isActive ? 'danger' : 'success'}" data-id="${user._id}">
        ${user.isActive ? 'Desactivar' : 'Activar'}
    </button>
    <button class="danger delete-user" data-id="${user._id}">Eliminar</button>
</div>
`;

return row;
}

/**
* Toggle user status
* @param {string} id - User ID
*/
async function toggleUserStatus(id) {
try {
const response = await makeApiRequest(`/admin/users/${id}/status`, 'PUT');

if (response.success) {
    showToast(`Usuario ${response.data.status === 'active' ? 'activado' : 'desactivado'} correctamente`);
    loadUsers();
    updateDashboardStats();
} else {
    throw new Error(response.message || 'Error al cambiar estado del usuario');
}
} catch (error) {
console.error('Error toggling user status:', error);
showToast(error.message || 'Error al cambiar estado del usuario', true);
}
}

/**
* Update user role
* @param {string} id - User ID
* @param {string} role - New role
*/
async function updateUserRole(id, role) {
try {
const response = await makeApiRequest(`/admin/users/${id}`, 'PUT', { role });

if (response.success) {
    showToast(`Rol actualizado a ${role}`);
} else {
    throw new Error(response.message || 'Error al actualizar el rol');
    
    // Reload to reset select
    loadUsers();
}
} catch (error) {
console.error('Error updating user role:', error);
showToast(error.message || 'Error al actualizar el rol', true);

// Reload to reset select
loadUsers();
}
}

/**
* Delete user
* @param {string} id - User ID
*/
async function deleteUser(id) {
confirmAction('¿Está seguro de que desea eliminar este usuario? Esta acción no se puede deshacer.', async () => {
try {
    const response = await makeApiRequest(`/admin/users/${id}`, 'DELETE');
    
    if (response.success) {
        showToast('Usuario eliminado correctamente');
        loadUsers();
        updateDashboardStats();
    } else {
        throw new Error(response.message || 'Error al eliminar el usuario');
    }
} catch (error) {
    console.error('Error deleting user:', error);
    showToast(error.message || 'Error al eliminar el usuario', true);
}
});
}

// =============================================
// ACCESSIBILITY
// =============================================

// High contrast mode toggle
const highContrastToggle = document.getElementById('high-contrast-mode');
if (highContrastToggle) {
// Check if saved preference exists
const highContrastSaved = localStorage.getItem('highContrast') === 'true';

if (highContrastSaved) {
document.body.classList.add('high-contrast');
highContrastToggle.checked = true;
}

highContrastToggle.addEventListener('change', () => {
if (highContrastToggle.checked) {
    document.body.classList.add('high-contrast');
    localStorage.setItem('highContrast', 'true');
} else {
    document.body.classList.remove('high-contrast');
    localStorage.setItem('highContrast', 'false');
}
});
}

// Large text mode toggle
const largeTextToggle = document.getElementById('large-text-mode');
if (largeTextToggle) {
// Check if saved preference exists
const largeTextSaved = localStorage.getItem('largeText') === 'true';

if (largeTextSaved) {
document.body.classList.add('large-text');
largeTextToggle.checked = true;
}

largeTextToggle.addEventListener('change', () => {
if (largeTextToggle.checked) {
    document.body.classList.add('large-text');
    localStorage.setItem('largeText', 'true');
} else {
    document.body.classList.remove('large-text');
    localStorage.setItem('largeText', 'false');
}
});
}

// =============================================
// INITIALIZATION
// =============================================

// Tab functionality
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
document.getElementById(contentId).classList.add('active');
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
            // Implement user search
            break;
    }
}, 300);
});
});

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



window.showSection = showSection;
window.editAnnouncement = editAnnouncement;
window.deleteAnnouncement = deleteAnnouncement;
window.editReflection = editReflection;
window.deleteReflection = deleteReflection;
window.editEvent = editEvent;
window.deleteEvent = deleteEvent;
window.editTestimonial = editTestimonial;
window.deleteTestimonial = deleteTestimonial;
window.approveComment = approveComment;
window.deleteComment = deleteComment;

});






