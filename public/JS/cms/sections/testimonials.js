// =============================================
// CMS ENHANCED JAVASCRIPT - TESTIMONIALS SECTION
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
            form.reset();

            // Clear EasyMDE editor
            if (window.editors && window.editors['testimonial-body']) {
                window.editors['testimonial-body'].value('');
            }

            if (isUpdate) {
                submitBtn.textContent = originalText;
                submitBtn.removeAttribute('data-id');
            }

            showToast(isUpdate ? 'Testimonio actualizado correctamente' : 'Testimonio creado correctamente');
            loadTestimonials();
            updateDashboardStats();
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
            if (window.editors && window.editors['testimonial-body']) {
            window.editors['testimonial-body'].value(testimonial.body);
            } else {
            document.getElementById('testimonial-body').value = testimonial.body;
            }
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