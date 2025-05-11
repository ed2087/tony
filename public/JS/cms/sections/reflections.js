// =============================================
// CMS ENHANCED JAVASCRIPT - REFLECTIONS SECTION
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

            // Clear EasyMDE editor
            if (window.editors && window.editors['reflection-body']) {
                window.editors['reflection-body'].value('');
            }

            // Reset update state
            if (isUpdate) {
                submitBtn.textContent = originalText;
                submitBtn.removeAttribute('data-id');
            }

            // Show success message
            showToast(isUpdate ? 'Reflexión actualizada correctamente' : 'Reflexión creada correctamente');
            loadReflections();
            updateDashboardStats();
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
            if (window.editors && window.editors['reflection-body']) {
            window.editors['reflection-body'].value(reflection.body);
            } else {
            document.getElementById('reflection-body').value = reflection.body;
            }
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