// =============================================
// CMS ENHANCED JAVASCRIPT - EVENTS SECTION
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
            form.reset();

            // Clear EasyMDE content
            if (window.editors && window.editors['event-description']) {
                window.editors['event-description'].value('');
            }

            if (isUpdate) {
                submitBtn.textContent = originalText;
                submitBtn.removeAttribute('data-id');
            }

            showToast(isUpdate ? 'Evento actualizado correctamente' : 'Evento creado correctamente');
            loadEvents();
            updateDashboardStats();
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
            if (window.editors && window.editors['event-description']) {
                window.editors['event-description'].value(event.description);
            } else {
                document.getElementById('event-description').value = event.description;
            }

            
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