// =============================================
// CMS ENHANCED JAVASCRIPT - ANNOUNCEMENTS SECTION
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

            // Clear EasyMDE editor content
            if (window.editors && window.editors['announcement-body']) {
                window.editors['announcement-body'].value('');
            }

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
                <p>${announcement.body.length > 150 ? announcement.body.substring(0, 150) + '...' : announcement.body}</p>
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

/**
 * Edit an announcement
 * @param {string} id - Announcement ID
 */
async function editAnnouncement(id) {
    console.log('Editing announcement with ID:', id);
    
    if (!id) {
        showToast('Error: ID de anuncio no proporcionado', true);
        return;
    }

    try {
        const response = await makeApiRequest(`/admin/announcements/${id}`);
        const announcement = response.data;

        if (!announcement) throw new Error('Anuncio no encontrado');

        // Set title
        document.getElementById('announcement-title').value = announcement.title;

        // ✅ Set EasyMDE content if editor is active, otherwise set raw textarea
        const bodyEditor = window.editors && window.editors['announcement-body'];
        if (bodyEditor) {
            bodyEditor.value(announcement.body || '');
        } else {
            document.getElementById('announcement-body').value = announcement.body || '';
        }

        // Handle expiration date
        const dateInput = document.getElementById('announcement-date');
        if (announcement.expiresAt) {
            const expiryDate = new Date(announcement.expiresAt);
            dateInput.value = expiryDate.toISOString().slice(0, 16);
        } else {
            dateInput.value = '';
        }

        // Pinned checkbox
        document.getElementById('announcement-pinned').checked = !!announcement.isPinned;

        // Submit button state
        const submitBtn = document.querySelector('#announcement-form button[type="submit"]');
        submitBtn.textContent = 'Actualizar Anuncio';
        submitBtn.dataset.id = id;

        // Scroll to form
        document.getElementById('announcement-form').scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error('Error loading announcement:', error);
        showToast('Error al cargar el anuncio', true);
    }
}


/**
 * Delete an announcement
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