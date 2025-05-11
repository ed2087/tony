// =============================================
// CMS ENHANCED JAVASCRIPT - COMMENTS SECTION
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
        console.log("loadApprovedComments", response)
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
        const response = await makeApiRequest(`/comments/approve/${id}`, 'PUT');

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




document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.tabs .tab');
    const contents = document.querySelectorAll('.tab-content');
  
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetId = tab.id.replace('-tab', '-content');
  
        // Remove active from all
        tabs.forEach(t => t.classList.remove('active'));
        contents.forEach(c => c.classList.remove('active'));
  
        // Activate clicked tab
        tab.classList.add('active');
        document.getElementById(targetId).classList.add('active');
  
        // Trigger correct loader
        if (tab.id === 'pending-comments-tab') {
          loadPendingComments();
        } else if (tab.id === 'approved-comments-tab') {
          loadApprovedComments();
        } else if (tab.id === 'all-comments-tab') {
          loadAllComments();
        }
      });
    });
  });
  