// MyUnpack App - JavaScript

// Config
const CONFIG = {
    // Google Apps Script Web App URL (ต้องสร้างเอง)
    SCRIPT_URL: '',  // จะใช้ localStorage แทนถ้าไม่มี
    STORAGE_KEY: 'myunpack_items',
    USER_KEY: 'myunpack_user'
};

// State
let currentUser = null;
let items = [];
let editingItem = null;

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const itemsGrid = document.getElementById('items-grid');
const emptyState = document.getElementById('empty-state');
const itemModal = document.getElementById('item-modal');
const viewModal = document.getElementById('view-modal');
const loading = document.getElementById('loading');
const itemForm = document.getElementById('item-form');

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
    // Check if user is logged in
    const savedUser = localStorage.getItem(CONFIG.USER_KEY);
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showApp();
    }

    // Load items
    loadItems();

    // Event Listeners
    setupEventListeners();
}

function setupEventListeners() {
    // Demo login
    document.getElementById('demo-login').addEventListener('click', () => {
        loginDemo();
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', logout);

    // Add item button
    document.getElementById('add-item-btn').addEventListener('click', () => {
        openItemModal();
    });

    // Close modals
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });

    document.getElementById('cancel-btn').addEventListener('click', closeModals);

    // Click outside modal to close
    [itemModal, viewModal].forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModals();
        });
    });

    // Image preview
    document.getElementById('item-image').addEventListener('change', handleImageUpload);

    // Form submit
    itemForm.addEventListener('submit', handleFormSubmit);

    // Edit/Delete buttons
    document.getElementById('edit-item-btn').addEventListener('click', () => {
        const id = viewModal.dataset.itemId;
        closeModals();
        openItemModal(id);
    });

    document.getElementById('delete-item-btn').addEventListener('click', () => {
        const id = viewModal.dataset.itemId;
        if (confirm('ต้องการลบรายการนี้หรือไม่?')) {
            deleteItem(id);
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModals();
    });
}

// Auth Functions
function handleCredentialResponse(response) {
    // Decode JWT token from Google
    const payload = JSON.parse(atob(response.credential.split('.')[1]));
    currentUser = {
        id: payload.sub,
        name: payload.name,
        email: payload.email,
        picture: payload.picture
    };
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(currentUser));
    showApp();
}

// Make it available globally for Google Sign-In
window.handleCredentialResponse = handleCredentialResponse;

function loginDemo() {
    currentUser = {
        id: 'demo',
        name: 'Demo User',
        email: 'demo@myunpack.app'
    };
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(currentUser));
    showApp();
}

function logout() {
    currentUser = null;
    localStorage.removeItem(CONFIG.USER_KEY);
    loginScreen.classList.add('active');
    appScreen.classList.remove('active');
}

function showApp() {
    loginScreen.classList.remove('active');
    appScreen.classList.add('active');
    document.getElementById('user-name').textContent = currentUser.name;
    renderItems();
}

// Data Functions
function loadItems() {
    const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
    items = saved ? JSON.parse(saved) : [];
}

function saveItems() {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(items));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Render Functions
function renderItems() {
    if (items.length === 0) {
        itemsGrid.innerHTML = '';
        emptyState.classList.add('show');
        return;
    }

    emptyState.classList.remove('show');

    // Sort by date (newest first)
    const sorted = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    itemsGrid.innerHTML = sorted.map(item => `
        <div class="item-card" data-id="${item.id}">
            <div class="item-card-image">
                ${item.image ? `<img src="${item.image}" alt="${item.name}">` : '📦'}
            </div>
            <div class="item-card-body">
                <h3>${escapeHtml(item.name)}</h3>
                <p>${escapeHtml(item.description || 'ไม่มีรายละเอียด')}</p>
                <div class="item-card-meta">
                    <span>${item.date ? formatDate(item.date) : '-'}</span>
                    <span class="item-card-price">${item.price ? formatPrice(item.price) : '-'}</span>
                </div>
            </div>
        </div>
    `).join('');

    // Add click events
    document.querySelectorAll('.item-card').forEach(card => {
        card.addEventListener('click', () => {
            openViewModal(card.dataset.id);
        });
    });
}

// Modal Functions
function openItemModal(id = null) {
    editingItem = id ? items.find(item => item.id === id) : null;

    // Reset form
    itemForm.reset();
    document.getElementById('image-preview').innerHTML = '<span>📷 คลิกเพื่อเลือกรูป</span>';

    if (editingItem) {
        document.getElementById('modal-title').textContent = 'แก้ไขรายการ';
        document.getElementById('item-id').value = editingItem.id;
        document.getElementById('item-name').value = editingItem.name;
        document.getElementById('item-description').value = editingItem.description || '';
        document.getElementById('item-pros').value = editingItem.pros || '';
        document.getElementById('item-cons').value = editingItem.cons || '';
        document.getElementById('item-date').value = editingItem.date || '';
        document.getElementById('item-price').value = editingItem.price || '';

        if (editingItem.image) {
            document.getElementById('image-preview').innerHTML = `<img src="${editingItem.image}">`;
        }
    } else {
        document.getElementById('modal-title').textContent = 'เพิ่มของใหม่';
        document.getElementById('item-id').value = '';
        // Set default date to today
        document.getElementById('item-date').value = new Date().toISOString().split('T')[0];
    }

    itemModal.classList.add('active');
    document.getElementById('item-name').focus();
}

function openViewModal(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;

    viewModal.dataset.itemId = id;

    document.getElementById('view-image').innerHTML = item.image
        ? `<img src="${item.image}">`
        : '📦';
    document.getElementById('view-name').textContent = item.name;
    document.getElementById('view-date').textContent = item.date ? formatDate(item.date) : '-';
    document.getElementById('view-price').textContent = item.price ? formatPrice(item.price) : '-';
    document.getElementById('view-description').textContent = item.description || 'ไม่มีรายละเอียด';
    document.getElementById('view-pros').textContent = item.pros || '-';
    document.getElementById('view-cons').textContent = item.cons || '-';

    viewModal.classList.add('active');
}

function closeModals() {
    itemModal.classList.remove('active');
    viewModal.classList.remove('active');
    editingItem = null;
}

// Form Handling
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('รูปภาพต้องมีขนาดไม่เกิน 5MB');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        document.getElementById('image-preview').innerHTML = `<img src="${event.target.result}">`;
    };
    reader.readAsDataURL(file);
}

function handleFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('item-id').value;
    const imageEl = document.querySelector('#image-preview img');

    const itemData = {
        id: id || generateId(),
        name: document.getElementById('item-name').value.trim(),
        description: document.getElementById('item-description').value.trim(),
        pros: document.getElementById('item-pros').value.trim(),
        cons: document.getElementById('item-cons').value.trim(),
        date: document.getElementById('item-date').value,
        price: document.getElementById('item-price').value,
        image: imageEl ? imageEl.src : (editingItem?.image || ''),
        createdAt: id ? (editingItem?.createdAt || new Date().toISOString()) : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (id) {
        // Update existing
        const index = items.findIndex(i => i.id === id);
        if (index !== -1) {
            items[index] = itemData;
        }
    } else {
        // Add new
        items.push(itemData);
    }

    saveItems();
    renderItems();
    closeModals();
}

function deleteItem(id) {
    items = items.filter(item => item.id !== id);
    saveItems();
    renderItems();
    closeModals();
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatPrice(price) {
    return new Intl.NumberFormat('th-TH', {
        style: 'currency',
        currency: 'THB',
        minimumFractionDigits: 0
    }).format(price);
}

// Show/Hide Loading
function showLoading() {
    loading.classList.add('active');
}

function hideLoading() {
    loading.classList.remove('active');
}
