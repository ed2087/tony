// =============================================
// CMS ENHANCED JAVASCRIPT - ACCESSIBILITY FEATURES
// =============================================

/**
 * Initialize accessibility features
 */
function initAccessibility() {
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
}