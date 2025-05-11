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
    }
    
    setTimeout(() => {
        toast.classList.remove('show');
        toast.classList.remove('error');
    }, 3000);
}

/**
 * Make API request with error handling
 * @param {string} url - Endpoint URL
 * @param {string} method - HTTP method
 * @param {object} data - Request data
 */
async function makeApiRequest(url, method = 'GET', data = null) {
    try {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include' // ⬅️ THIS IS CRITICAL
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        throw error;
    }
}


/**
 * Switch between sections
 * @param {string} sectionId - ID of section to show
 */
function showSection(sectionId) {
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
    
    // Load data if needed
    if (sectionId === 'announcements') loadAnnouncements();
    if (sectionId === 'reflections') loadReflections();
    if (sectionId === 'events') loadEvents();
    if (sectionId === 'users') loadUsers();
    if (sectionId === 'dashboard') updateDashboardStats();
}

/**
 * Update dashboard statistics
 */
async function updateDashboardStats() {
    try {
        console.log('Updating dashboard stats...');
        const [announcements, reflections, events, users] = await Promise.all([
            makeApiRequest('/admin/announcements'),
            makeApiRequest('/admin/reflections'),
            makeApiRequest('/admin/events'),
            makeApiRequest('/admin/users')
        ]);

        console.log('Dashboard data:', { announcements, reflections, events, users });
        const upcomingEvents = events.data.filter(event => {
            return new Date(event.date) >= new Date();
        });
        
        const activeUsers = users.data.filter(user => user.status === 'active');
        
        document.getElementById('announcements-count').textContent = announcements.data.length;
        document.getElementById('reflections-count').textContent = reflections.data.length;
        document.getElementById('events-count').textContent = upcomingEvents.length;
        document.getElementById('users-count').textContent = activeUsers.length;
    } catch (error) {
        console.error('Error updating dashboard:', error);
        showToast('Failed to load dashboard data', true);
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
    const btn = e.target.querySelector('button');

    const title = document.getElementById('announcement-title').value;
    const body = document.getElementById('announcement-body').value;
    const isoDate = document.getElementById('announcement-date')?.value;


    const announcement = { title, body, expirationDate : isoDate ? new Date(isoDate) : null };

    console.log('Announcement data:', announcement);

    const originalText = btn.textContent;
    btn.textContent = 'Processing...';
    btn.disabled = true;

    try {
        const isUpdate = btn.textContent === 'Update Announcement';
        let response;
        console.log('isUpdate:', isUpdate);
        console.log('Button text:', btn.textContent);
        if (isUpdate) {
            const announcementId = btn.dataset.id;
            response = await makeApiRequest(`/admin/announcements/${announcementId}`, 'PUT', announcement);
            console.log('Update response:', response);
        } else {
            response = await makeApiRequest('/admin/announcements', 'POST', announcement);
            console.log('Create response:', response);
        }

        e.target.reset();
        loadAnnouncements();
        updateDashboardStats();
        showToast(`Announcement ${isUpdate ? 'updated' : 'posted'} successfully!`);

        if (isUpdate) {
            btn.textContent = 'Post Announcement';
            btn.removeAttribute('data-id');
            btn.onclick = handleAnnouncementSubmit;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to submit announcement', true);
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}


/**
 * Load and display announcements
 * @param {string} searchTerm - Optional search term to filter announcements
 */
async function loadAnnouncements(searchTerm = '') {
    try {
        const container = document.getElementById('announcements-list');
        container.innerHTML = '<p>Loading announcements...</p>';
        
        const response = await makeApiRequest('/admin/announcements');
        const announcements = response.data;
        
        container.innerHTML = '';
        
        if (!announcements || announcements.length === 0) {
            container.innerHTML = '<p>No announcements yet.</p>';
            return;
        }

        // Filter if search term exists
        const filtered = searchTerm 
            ? announcements.filter(a => 
                a.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                a.body.toLowerCase().includes(searchTerm.toLowerCase()))
            : announcements;

        if (filtered.length === 0) {
            container.innerHTML = '<p>No announcements match your search.</p>';
            return;
        }

        filtered.forEach(announcement => {
            const expiresAtText = announcement.expiresAt 
            ? `Expires: ${new Date(announcement.expiresAt).toLocaleString()}`
            : 'No expiration';
        

            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <h3>${announcement.title}</h3>
                <p>${announcement.body}</p>
                <small>${new Date(announcement.createdAt).toLocaleString()}</small>
                <small style="display:block; margin-top: 4px; font-style: italic; color: gray;">${expiresAtText}</small>
                <div class="card-actions">
                    <button onclick="editAnnouncement('${announcement._id}')">Edit</button>
                    <button class="danger" onclick="deleteAnnouncement('${announcement._id}')">Delete</button>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading announcements:', error);
        document.getElementById('announcements-list').innerHTML = '<p>Failed to load announcements.</p>';
        showToast('Failed to load announcements', true);
    }
}


/**
 * Delete an announcement
 * @param {string} id - ID of announcement to delete
 */
async function deleteAnnouncement(id) {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    
    try {
        await makeApiRequest(`/admin/announcements/${id}`, 'DELETE');
        loadAnnouncements();
        updateDashboardStats();
        showToast('Announcement deleted');
    } catch (error) {
        console.error('Error deleting announcement:', error);
        showToast('Failed to delete announcement', true);
    }
}

/**
 * Edit an announcement
 * @param {string} id - ID of announcement to edit editAnnouncement
 */
async function editAnnouncement(id) {
    try {
        console.log('Editing announcement with ID:', id);
        const response = await makeApiRequest(`/admin/announcements/${id}`);
        const announcement = response.data;

        console.log('Editing announcement:', announcement.expiresAt);
        
        if (announcement) {
            document.getElementById('announcement-title').value = announcement.title;
            document.getElementById('announcement-body').value = announcement.body;
            document.getElementById('announcement-date').value = announcement.expiresAt
                ? new Date(announcement.expiresAt).toISOString().slice(0, 16)
                : '';
        
            const btn = document.querySelector('#announcement-form button');
            btn.textContent = 'Update Announcement';
            btn.dataset.id = id;
        }
        
    } catch (error) {
        console.error('Error loading announcement:', error);
        showToast('Failed to load announcement for editing', true);
    }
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
    
    const title = document.getElementById('reflection-title').value;
    const body = document.getElementById('reflection-body').value;
    const tags = document.getElementById('reflection-tags').value.split(',').map(t => t.trim());
    
    const reflection = {
        title,
        body,
        tags
    };
    
    try {
        const btn = e.target.querySelector('button');
        const originalText = btn.textContent;
        btn.textContent = 'Processing...';
        btn.disabled = true;

        const isUpdate = btn.textContent === 'Update Reflection';
        let response;

        if (isUpdate) {
            const reflectionId = btn.dataset.id;
            response = await makeApiRequest(`/admin/reflections/${reflectionId}`, 'PUT', reflection);
        } else {
            response = await makeApiRequest('/admin/reflections', 'POST', reflection);
        }

        e.target.reset();
        loadReflections();
        updateDashboardStats();
        showToast(`Reflection ${isUpdate ? 'updated' : 'posted'} successfully!`);

        if (isUpdate) {
            btn.textContent = 'Post Reflection';
            btn.removeAttribute('data-id');
            btn.onclick = handleReflectionSubmit;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(`Failed to ${isUpdate ? 'update' : 'post'} reflection`, true);
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

/**
 * Load and display reflections
 * @param {string} searchTerm - Optional search term to filter reflections
 */
async function loadReflections(searchTerm = '') {
    try {
        const container = document.getElementById('reflections-list');
        container.innerHTML = '<p>Loading reflections...</p>';
        
        const response = await makeApiRequest('/admin/reflections');
        const reflections = response.data;
        
        container.innerHTML = '';
        
        if (!reflections || reflections.length === 0) {
            container.innerHTML = '<p>No reflections yet.</p>';
            return;
        }
        
        // Filter reflections if search term exists
        const filtered = searchTerm 
            ? reflections.filter(r => 
                r.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                r.body.toLowerCase().includes(searchTerm.toLowerCase()) ||
                r.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())))
            : reflections;
        
        if (filtered.length === 0) {
            container.innerHTML = '<p>No reflections match your search.</p>';
            return;
        }
        
        filtered.forEach(reflection => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <h3>${reflection.title}</h3>
                <p>${reflection.body}</p>
                <div>${reflection.tags.map(t => `<span class="badge">${t}</span>`).join(' ')}</div>
                <small>${new Date(reflection.createdAt).toLocaleString()}</small>
                <div class="card-actions">
                    <button onclick="editReflection('${reflection._id}')">Edit</button>
                    <button class="danger" onclick="deleteReflection('${reflection._id}')">Delete</button>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading reflections:', error);
        document.getElementById('reflections-list').innerHTML = '<p>Failed to load reflections.</p>';
        showToast('Failed to load reflections', true);
    }
}

/**
 * Delete a reflection
 * @param {string} id - ID of reflection to delete
 */
async function deleteReflection(id) {
    if (!confirm('Are you sure you want to delete this reflection?')) return;
    
    try {
        await makeApiRequest(`/admin/reflections/${id}`, 'DELETE');
        loadReflections();
        updateDashboardStats();
        showToast('Reflection deleted');
    } catch (error) {
        console.error('Error deleting reflection:', error);
        showToast('Failed to delete reflection', true);
    }
}

/**
 * Edit a reflection
 * @param {string} id - ID of reflection to edit
 */
async function editReflection(id) {
    try {
        const response = await makeApiRequest(`/admin/reflections/${id}`);
        const reflection = response.data;
        
        if (reflection) {
            document.getElementById('reflection-title').value = reflection.title;
            document.getElementById('reflection-body').value = reflection.body;
            document.getElementById('reflection-tags').value = reflection.tags.join(', ');
            
            const btn = document.querySelector('#reflection-form button');
            btn.textContent = 'Update Reflection';
            btn.dataset.id = id;
        }
    } catch (error) {
        console.error('Error loading reflection:', error);
        showToast('Failed to load reflection for editing', true);
    }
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
    
    const title = document.getElementById('event-title').value;
    const date = document.getElementById('event-date').value;
    const location = document.getElementById('event-location').value;
    const description = document.getElementById('event-description').value;
    
    const event = {
        title,
        date,
        location,
        description
    };
    
    try {
        const btn = e.target.querySelector('button');
        const originalText = btn.textContent;
        btn.textContent = 'Processing...';
        btn.disabled = true;

        const isUpdate = btn.textContent === 'Update Event';
        let response;

        if (isUpdate) {
            const eventId = btn.dataset.id;
            response = await makeApiRequest(`/admin/events/${eventId}`, 'PUT', event);
        } else {
            response = await makeApiRequest('/admin/events', 'POST', event);
        }

        e.target.reset();
        loadEvents();
        updateDashboardStats();
        showToast(`Event ${isUpdate ? 'updated' : 'added'} successfully!`);

        if (isUpdate) {
            btn.textContent = 'Add Event';
            btn.removeAttribute('data-id');
            btn.onclick = handleEventSubmit;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(`Failed to ${isUpdate ? 'update' : 'add'} event`, true);
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

/**
 * Load and display events
 * @param {string} searchTerm - Optional search term to filter events
 */
async function loadEvents(searchTerm = '') {
    try {
        const container = document.getElementById('events-list');
        container.innerHTML = '<p>Loading events...</p>';
        
        const response = await makeApiRequest('/admin/events');
        const events = response.data;
        
        container.innerHTML = '';
        
        if (!events || events.length === 0) {
            container.innerHTML = '<p>No events yet.</p>';
            return;
        }
        
        // Filter events if search term exists
        const filtered = searchTerm 
            ? events.filter(e => 
                e.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                e.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                e.description.toLowerCase().includes(searchTerm.toLowerCase()))
            : events;
        
        if (filtered.length === 0) {
            container.innerHTML = '<p>No events match your search.</p>';
            return;
        }
        
        // Sort events by date
        filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        filtered.forEach(event => {
            const eventDate = new Date(event.date);
            const now = new Date();
            const isUpcoming = eventDate >= now;
            
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3>${event.title}</h3>
                    <span class="badge">${isUpcoming ? 'Upcoming' : 'Past'}</span>
                </div>
                <p><strong>Date:</strong> ${eventDate.toLocaleDateString()}</p>
                <p><strong>Location:</strong> ${event.location}</p>
                <p>${event.description}</p>
                <div class="card-actions">
                    <button onclick="editEvent('${event._id}')">Edit</button>
                    <button class="danger" onclick="deleteEvent('${event._id}')">Delete</button>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading events:', error);
        document.getElementById('events-list').innerHTML = '<p>Failed to load events.</p>';
        showToast('Failed to load events', true);
    }
}

/**
 * Delete an event
 * @param {string} id - ID of event to delete
 */
async function deleteEvent(id) {
    if (!confirm('Are you sure you want to delete this event?')) return;
    
    try {
        await makeApiRequest(`/admin/events/${id}`, 'DELETE');
        loadEvents();
        updateDashboardStats();
        showToast('Event deleted');
    } catch (error) {
        console.error('Error deleting event:', error);
        showToast('Failed to delete event', true);
    }
}

/**
 * Edit an event
 * @param {string} id - ID of event to edit
 */
async function editEvent(id) {
    try {
        const response = await makeApiRequest(`/admin/events/${id}`);
        const event = response.data;
        
        if (event) {
            document.getElementById('event-title').value = event.title;
            document.getElementById('event-date').value = event.date.split('T')[0];
            document.getElementById('event-location').value = event.location;
            document.getElementById('event-description').value = event.description;
            
            const btn = document.querySelector('#event-form button');
            btn.textContent = 'Update Event';
            btn.dataset.id = id;
        }
    } catch (error) {
        console.error('Error loading event:', error);
        showToast('Failed to load event for editing', true);
    }
}

// =============================================
// USER MANAGEMENT SECTION
// =============================================

/**
 * Load and display users
 * @param {string} searchTerm - Optional search term to filter users
 */
async function loadUsers(searchTerm = '') {
    try {
        const container = document.getElementById('users-list');
        container.innerHTML = '<p>Loading users...</p>';
        
        const response = await makeApiRequest('/admin/users');
        const users = response.data;
        
        container.innerHTML = '';
        
        if (!users || users.length === 0) {
            container.innerHTML = '<p>No users yet.</p>';
            return;
        }
        
        // Filter users if search term exists
        const filtered = searchTerm 
            ? users.filter(u => 
                u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                u.email.toLowerCase().includes(searchTerm.toLowerCase()))
            : users;
        
        if (filtered.length === 0) {
            container.innerHTML = '<p>No users match your search.</p>';
            return;
        }
        
        filtered.forEach(user => {
            const row = document.createElement('div');
            row.className = 'user-row';
            row.innerHTML = `
                <div><strong>${user.name}</strong></div>
                <div>${user.email}</div>
                <div>
                    <select onchange="updateUserRole('${user._id}', this.value)" class="role-select">
                        <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
                        <option value="moderator" ${user.role === 'moderator' ? 'selected' : ''}>Moderator</option>
                        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </div>
                <div>
                    <span class="status-badge ${user.status === 'inactive' ? 'inactive' : ''}">
                        ${user.status}
                    </span>
                </div>
                <div class="actions">
                    <button onclick="toggleUserStatus('${user._id}')" class="${user.status === 'active' ? 'danger' : 'success'}">
                        ${user.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button class="danger" onclick="deleteUser('${user._id}')">Delete</button>
                </div>
            `;
            container.appendChild(row);
        });
        
        updateDashboardStats();
    } catch (error) {
        console.error('Error loading users:', error);
        document.getElementById('users-list').innerHTML = '<p>Failed to load users.</p>';
        showToast('Failed to load users', true);
    }
}

/**
 * Update user role
 * @param {string} userId - ID of user to update
 * @param {string} newRole - New role for user
 */
async function updateUserRole(userId, newRole) {
    try {
        await makeApiRequest(`/admin/users/${userId}/role`, 'PUT', { role: newRole });
        showToast(`User role updated to ${newRole}`);
    } catch (error) {
        console.error('Error updating user role:', error);
        showToast('Failed to update user role', true);
    }
}

/**
 * Toggle user status (active/inactive)
 * @param {string} userId - ID of user to toggle
 */
async function toggleUserStatus(userId) {
    try {
        const response = await makeApiRequest(`/admin/users/${userId}/status`, 'PUT');
        loadUsers();
        showToast(`User ${response.data.status === 'active' ? 'activated' : 'deactivated'}`);
    } catch (error) {
        console.error('Error toggling user status:', error);
        showToast('Failed to toggle user status', true);
    }
}

/**
 * Delete a user
 * @param {string} userId - ID of user to delete
 */
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
        await makeApiRequest(`/admin/users/${userId}`, 'DELETE');
        loadUsers();
        showToast('User deleted');
    } catch (error) {
        console.error('Error deleting user:', error);
        showToast('Failed to delete user', true);
    }
}

// =============================================
// INITIALIZATION
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    // Set up tab navigation
    document.querySelectorAll('nav button').forEach(button => {
        button.addEventListener('click', () => {
            showSection(button.dataset.section);
        });
    });
    
    // Set up search functionality
    document.getElementById('announcements-search').addEventListener('input', (e) => {
        loadAnnouncements(e.target.value);
    });
    
    document.getElementById('reflections-search').addEventListener('input', (e) => {
        loadReflections(e.target.value);
    });
    
    document.getElementById('events-search').addEventListener('input', (e) => {
        loadEvents(e.target.value);
    });
    
    document.getElementById('users-search').addEventListener('input', (e) => {
        loadUsers(e.target.value);
    });
    
    // Form event listeners
    document.getElementById('announcement-form').addEventListener('submit', handleAnnouncementSubmit);
    document.getElementById('reflection-form').addEventListener('submit', handleReflectionSubmit);
    document.getElementById('event-form').addEventListener('submit', handleEventSubmit);
    
    // Load initial data
    updateDashboardStats();

    console.log('CMS JavaScript loaded successfully!');
});