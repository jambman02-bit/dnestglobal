// ========================
// CONFIGURATION & INIT
// ========================
const firebaseConfig = {
    apiKey: "AIzaSyAXsq9svDEd56Ce5noPtIMDueLnyW6Zkxw",
    authDomain: "dnest-realestate.firebaseapp.com",
    databaseURL: "https://dnest-realestate-default-rtdb.firebaseio.com",
    projectId: "dnest-realestate",
    storageBucket: "dnest-realestate.appspot.com",
    messagingSenderId: "10019341610",
    appId: "1:10019341610:web:3bb8ea2af06351db7b4a53"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const database = firebase.database();


// Payment Gateway Configuration
const PAYMENT_CONFIG = {
    paystack: {
       key: 'pk_test_d6bb29d4374d712bb2635bf3200f9316fb65e8e4',
        handler: window.PaystackPop?.setup ? window.PaystackPop.setup : null
    },
    flutterwave: {
        key: 'FLWPUBK_TEST_your_flutterwave_key',
        handler: window.FlutterwaveCheckout || null
    }
};

// ========================
// CONSTANTS
// ========================
const SUBSCRIPTION_PLANS = {
    '1month': { amount: 30000, name: '1 Month Plan', duration: 1 },
    '3months': { amount: 60000, name: '3 Months Plan', duration: 3 },
    '6months': { amount: 150000, name: '6 Months Plan', duration: 6 },
    '1year': { amount: 300000, name: '1 Year Plan', duration: 12 }
};

const MAX_IMAGES = 3;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

// ========================
// STATE MANAGEMENT
// ========================
const AppState = {
    currentUser: null,
    selectedFiles: [],
    editSelectedFiles: [],
    selectedPlan: null,
    activeTab: 'your-properties',
    currentPropertyId: null,
    properties: {}
};

// ========================
// DOM ELEMENTS
// ========================
const DOM = {
    // Subscription Elements
    subscriptionStatus: document.getElementById('subscriptionStatus'),
    subscribeButton: document.getElementById('subscribeButton'),
    subscriptionPlans: document.getElementById('subscriptionPlans'),
    planOptions: document.querySelectorAll('.plan-option'),
    paymentMethodSelect: document.getElementById('paymentMethod'),
    paystackPaymentBtn: document.getElementById('paystackPaymentBtn'),
    flutterwavePaymentBtn: document.getElementById('flutterwavePaymentBtn'),
    confirmSubscription: document.getElementById('confirmSubscription'),
    
    // Property Management
    addPropertyButton: document.getElementById('addPropertyButton'),
    hotelPropertiesList: document.getElementById('hotelPropertiesList'),
    loadinghotelProperties: document.getElementById('loadinghotelProperties'),
    nohotelProperties: document.getElementById('nohotelProperties'),
    
    // Modals & Forms
    addPropertyModal: document.getElementById('addPropertyModal'),
    editPropertyModal: document.getElementById('editPropertyModal'),
    addPropertyForm: document.getElementById('addPropertyForm'),
    editPropertyForm: document.getElementById('editPropertyForm'),
    closeAddPropertyModalButton: document.getElementById('closeAddPropertyModalButton'),
    closeEditPropertyModalButton: document.getElementById('closeEditPropertyModalButton'),
    
    // Image Upload
    propertyImageInput: document.getElementById('propertyImageInput'),
    selectImagesButton: document.getElementById('selectImagesButton'),
    imagePreviewsContainer: document.getElementById('imagePreviewsContainer'),
    imageError: document.getElementById('imageError'),
    editPropertyImageInput: document.getElementById('editPropertyImageInput'),
    editSelectImagesButton: document.getElementById('editSelectImagesButton'),
    editImagePreviewsContainer: document.getElementById('editImagePreviewsContainer'),
    editImageError: document.getElementById('editImageError'),
    editPropertyIdInput: document.getElementById('editPropertyId'),
    
    // Profile Elements
    profileName: document.getElementById('profileName'),
    profileEmail: document.getElementById('profileEmail'),
    profilePhoneNumber: document.getElementById('profilePhoneNumber'),
    profileRegisteredByAgent: document.getElementById('profileRegisteredByAgent'),
    profileRegistrationDate: document.getElementById('profileRegistrationDate'),
    hotelProfileImage: document.getElementById('hotelProfileImage'),
    headerProfilePic: document.getElementById('headerProfilePic'),
    headerhotelName: document.getElementById('headerhotelName'),
    hotelProfileImageInput: document.getElementById('hotelProfileImageInput'),
    uploadhotelProfileImageButton: document.getElementById('uploadhotelProfileImageButton'),
    
    // Edit Profile
    editProfileButton: document.getElementById('editProfileButton'),
    editProfileModal: document.getElementById('editProfileModal'),
    closeEditProfileModalButton: document.getElementById('closeEditProfileModalButton'),
    editProfileForm: document.getElementById('editProfileForm'),
    modalName: document.getElementById('modalName'),
    modalEmail: document.getElementById('modalEmail'),
    modalPhoneNumber: document.getElementById('modalPhoneNumber'),
    saveProfileChangesButton: document.getElementById('saveProfileChangesButton'),
    
    // Payments
    paymentsTableBody: document.getElementById('paymentsTableBody'),
    loadingPaymentsRow: document.getElementById('loadingPaymentsRow'),
    noPaymentsRow: document.getElementById('noPaymentsRow'),
    
    // Logout
    logoutButton: document.getElementById('logoutButton'),
    
    // Tabs
    tabButtons: document.querySelectorAll('.tab-button'),
    tabContents: document.querySelectorAll('.tab-content')
};

// ========================
// UTILITY FUNCTIONS
// ========================
const Utils = {
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-[1001] ${
            type === 'success' ? 'bg-green-500' : 'bg-red-500'
        }`;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('opacity-0', 'transition-opacity', 'duration-300');
            setTimeout(() => toast.remove(), 300);
        }, 2700);
    },

    toggleModal(modalElement, show) {
        modalElement.classList.toggle('hidden', !show);
        document.body.style.overflow = show ? 'hidden' : '';
    },

    async convertFileToBase64(file) {
        return new Promise((resolve, reject) => {
            if (!IMAGE_TYPES.includes(file.type)) {
                return reject(new Error('Only JPG, PNG, or WEBP images are allowed'));
            }

            if (file.size > MAX_IMAGE_SIZE) {
                return reject(new Error(`Image too large (max ${MAX_IMAGE_SIZE/1024/1024}MB)`));
            }

            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    },

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-NG', {
            style: 'currency',
            currency: 'NGN',
            minimumFractionDigits: 0
        }).format(amount);
    },

    formatDate(dateString) {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    },

    debounce(func, delay) {
        let timeoutId;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    },

    validateImageFiles(files, isEdit = false) {
        const container = isEdit ? DOM.editImagePreviewsContainer : DOM.imagePreviewsContainer;
        const errorElement = isEdit ? DOM.editImageError : DOM.imageError;
        
        if (files.length === 0 || files.length > MAX_IMAGES) {
            errorElement.textContent = `Please select between 1 and ${MAX_IMAGES} images`;
            errorElement.classList.remove('hidden');
            container.innerHTML = '';
            return false;
        }
        
        errorElement.classList.add('hidden');
        return true;
    },

    displayImagePreviews(files, containerElement, isEdit = false) {
        containerElement.innerHTML = '';
        
        files.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imgContainer = document.createElement('div');
                imgContainer.className = 'relative group';
                imgContainer.innerHTML = `
                    <img src="${e.target.result}" class="image-preview" alt="Preview ${index + 1}">
                    <button class="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        &times;
                    </button>
                `;
                
                imgContainer.querySelector('button').addEventListener('click', () => {
                    if (isEdit) {
                        AppState.editSelectedFiles = AppState.editSelectedFiles.filter(f => f !== file);
                    } else {
                        AppState.selectedFiles = AppState.selectedFiles.filter(f => f !== file);
                    }
                    this.displayImagePreviews(isEdit ? AppState.editSelectedFiles : AppState.selectedFiles, containerElement, isEdit);
                });
                
                containerElement.appendChild(imgContainer);
            };
            reader.readAsDataURL(file);
        });
    }
};

// ========================
// SUBSCRIPTION MANAGEMENT
// ========================
const SubscriptionService = {
    async checkUserSubscription(userId) {
        try {
            const snapshot = await database.ref(`subscriptions/${userId}`).once('value');
            if (!snapshot.exists()) return { isActive: false, data: null };
            
            const subscriptionData = snapshot.val();
            const isActive = new Date(subscriptionData.expiryDate) > new Date();
            return { isActive, data: subscriptionData };
        } catch (error) {
            console.error("Subscription check failed:", error);
            return { isActive: false, data: null };
        }
    },

    async createSubscription(userId, plan) {
        const planConfig = SUBSCRIPTION_PLANS[plan];
        if (!planConfig) throw new Error('Invalid subscription plan');
        
        const now = new Date();
        const expiryDate = new Date();
        expiryDate.setMonth(now.getMonth() + planConfig.duration);

        const subscriptionData = {
            plan,
            amount: planConfig.amount,
            startDate: now.toISOString(),
            expiryDate: expiryDate.toISOString(),
            status: 'active'
        };

        await database.ref(`subscriptions/${userId}`).set(subscriptionData);
        return subscriptionData;
    },

    async recordPayment(userId, paymentData) {
        const paymentRef = database.ref('payments').push();
        await paymentRef.set({
            userId,
            ...paymentData,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        return paymentRef.key;
    },

    async processSubscriptionPayment(userId, plan, paymentMethod) {
        try {
            // Create subscription first
            const subscription = await this.createSubscription(userId, plan);
            
            // Record payment
            await this.recordPayment(userId, {
                amount: subscription.amount,
                type: 'subscription',
                description: `${plan} subscription`,
                method: paymentMethod,
                status: 'completed'
            });
            
            return true;
        } catch (error) {
            console.error("Subscription processing failed:", error);
            throw error;
        }
    }
};

// ========================
// PAYMENT PROCESSING
// ========================


const PaymentService = {
    async initializePaystack() {
        return new Promise((resolve) => {
            if (window.PaystackPop && window.PaystackPop.setup) {
                resolve(window.PaystackPop);
            } else {
                // Load Paystack script dynamically if not available
                const script = document.createElement('script');
                script.src = 'https://js.paystack.co/v1/inline.js';
                script.onload = () => resolve(window.PaystackPop);
                document.head.appendChild(script);
            }
        });
    },

    async initializeFlutterwave() {
        return new Promise((resolve) => {
            if (window.FlutterwaveCheckout) {
                resolve(window.FlutterwaveCheckout);
            } else {
                // Load Flutterwave script dynamically if not available
                const script = document.createElement('script');
                script.src = 'https://checkout.flutterwave.com/v3.js';
                script.onload = () => resolve(window.FlutterwaveCheckout);
                document.head.appendChild(script);
            }
        });
    },

    async processPayment(plan, paymentMethod) {
        try {
            const planConfig = SUBSCRIPTION_PLANS[plan];
            if (!planConfig) throw new Error('Invalid subscription plan');

            const paymentId = `DNEST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            if (paymentMethod === 'paystack') {
                const Paystack = await this.initializePaystack();
                return this.processPaystackPayment(Paystack, planConfig, paymentId);
            } else if (paymentMethod === 'flutterwave') {
                const Flutterwave = await this.initializeFlutterwave();
                return this.processFlutterwavePayment(Flutterwave, planConfig, paymentId);
            }
        } catch (error) {
            console.error("Payment initialization failed:", error);
            throw error;
        }
    },

    processPaystackPayment(Paystack, planConfig, paymentId) {
        return new Promise((resolve, reject) => {
            try {
                Paystack.setup({
                    key: PAYMENT_CONFIG.paystack.key,
                    email: AppState.currentUser.email,
                    amount: planConfig.amount * 100,
                    currency: 'NGN',
                    ref: paymentId,
                    metadata: {
                        custom_fields: [
                            {
                                display_name: "Customer Name",
                                variable_name: "customer_name",
                                value: AppState.currentUser.name
                            }
                        ]
                    },
                    callback: (response) => {
                        if (response.status === 'success') {
                            resolve({
                                paymentId,
                                amount: planConfig.amount,
                                method: 'paystack',
                                status: 'completed'
                            });
                        } else {
                            reject(new Error('Payment failed'));
                        }
                    },
                    onClose: () => {
                        reject(new Error('Payment window closed'));
                    }
                }).openIframe();
            } catch (error) {
                console.error("Paystack setup error:", error);
                reject(new Error('Failed to initialize payment'));
            }
        });
    },

    processFlutterwavePayment(Flutterwave, planConfig, paymentId) {
        return new Promise((resolve, reject) => {
            try {
                Flutterwave({
                    public_key: PAYMENT_CONFIG.flutterwave.key,
                    tx_ref: paymentId,
                    amount: planConfig.amount,
                    currency: "NGN",
                    payment_options: "card, banktransfer, ussd",
                    customer: {
                        email: AppState.currentUser.email,
                        name: AppState.currentUser.name
                    },
                    customizations: {
                        title: "DNEST Subscription",
                        description: `Payment for ${planConfig.name}`,
                        logo: "https://your-logo-url.com/logo.png"
                    },
                    callback: (response) => {
                        if (response.status === 'successful') {
                            resolve({
                                paymentId,
                                amount: planConfig.amount,
                                method: 'flutterwave',
                                status: 'completed'
                            });
                        } else {
                            reject(new Error('Payment failed'));
                        }
                    },
                    onclose: () => {
                        reject(new Error('Payment window closed'));
                    }
                });
            } catch (error) {
                console.error("Flutterwave setup error:", error);
                reject(new Error('Failed to initialize payment'));
            }
        });
    }
};

// ========================
// PROPERTY MANAGEMENT
// ========================
const PropertyService = {
    async getPropertiesByHotel(hotelId) {
        try {
            const snapshot = await database.ref('properties')
                .orderByChild('hotelId')
                .equalTo(hotelId)
                .once('value');
            
            return snapshot.val() || {};
        } catch (error) {
            console.error("Failed to fetch properties:", error);
            throw error;
        }
    },

    async addProperty(propertyData) {
        try {
            const newPropertyRef = database.ref('properties').push();
            await newPropertyRef.set({
                ...propertyData,
                createdAt: firebase.database.ServerValue.TIMESTAMP,
                updatedAt: firebase.database.ServerValue.TIMESTAMP
            });
            return newPropertyRef.key;
        } catch (error) {
            console.error("Failed to add property:", error);
            throw error;
        }
    },

    async updateProperty(propertyId, updates) {
        try {
            await database.ref(`properties/${propertyId}`).update({
                ...updates,
                updatedAt: firebase.database.ServerValue.TIMESTAMP
            });
        } catch (error) {
            console.error("Failed to update property:", error);
            throw error;
        }
    },

    async deleteProperty(propertyId) {
        try {
            await database.ref(`properties/${propertyId}`).remove();
        } catch (error) {
            console.error("Failed to delete property:", error);
            throw error;
        }
    },

    async uploadImages(images) {
        const imageUrls = {};
        
        await Promise.all(images.map(async (image, index) => {
            try {
                const imagePath = `properties/${AppState.currentUser.id}/${Date.now()}-${index}`;
                const storageRef = storage.ref(imagePath);
                await storageRef.put(image);
                const downloadURL = await storageRef.getDownloadURL();
                imageUrls[`image${index + 1}`] = downloadURL;
            } catch (error) {
                console.error("Image upload failed:", error);
                throw new Error("Failed to upload images");
            }
        }));
        
        return imageUrls;
    }
};

// ========================
// USER PROFILE MANAGEMENT
// ========================
const ProfileService = {
    async updateProfile(userId, updates) {
        try {
            await database.ref(`users/${userId}`).update(updates);
            return true;
        } catch (error) {
            console.error("Profile update failed:", error);
            throw error;
        }
    },

    async uploadProfileImage(userId, file) {
        try {
            const imagePath = `profile_images/${userId}`;
            const storageRef = storage.ref(imagePath);
            await storageRef.put(file);
            return await storageRef.getDownloadURL();
        } catch (error) {
            console.error("Profile image upload failed:", error);
            throw error;
        }
    }
};

// ========================
// UI COMPONENTS
// ========================
const UIComponents = {
    renderPropertyCard(property) {
        const card = document.createElement('div');
        card.className = 'dashboard-card overflow-hidden flex flex-col relative';
        card.innerHTML = `
            <div class="relative h-48 w-full bg-gray-200 overflow-hidden">
                <img src="${property.images?.image1 || '../img/user.jpg'}" 
                     alt="${property.title}" 
                     class="w-full h-full object-cover">
                <span class="absolute top-2 left-2 bg-blue-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
                    ${property.type === 'booking' ? 'For booking' : 'For Sale'}
                </span>
            </div>
            <div class="p-4 flex-1 flex flex-col">
                <h3 class="text-xl font-semibold text-gray-800 mb-2">${property.title}</h3>
                <p class="text-gray-600 text-sm mb-2 line-clamp-3">${property.description}</p>
                <p class="text-lg font-bold text-green-600 mb-2">${Utils.formatCurrency(property.price)}</p>
                <p class="text-gray-500 text-sm flex items-center mb-4">
                    <i class="fas fa-map-marker-alt mr-2"></i> ${property.location}
                </p>
                <div class="flex-grow"></div>
                <div class="flex space-x-2 mt-4">
                    <button class="edit-property-btn bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-2 px-4 rounded-lg text-sm transition duration-300 ease-in-out flex-1" data-property-id="${property.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="delete-property-btn bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg text-sm transition duration-300 ease-in-out flex-1" data-property-id="${property.id}">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </div>
            </div>
        `;
        
        card.querySelector('.edit-property-btn').addEventListener('click', (e) => {
            EventHandlers.openEditPropertyModal(e.currentTarget.dataset.propertyId);
        });
        
        card.querySelector('.delete-property-btn').addEventListener('click', (e) => {
            EventHandlers.deletePropertyHandler(e.currentTarget.dataset.propertyId);
        });
        
        return card;
    },

    renderSubscriptionStatus(isActive, subscriptionData) {
        if (!DOM.subscriptionStatus) return;
        
        if (isActive && subscriptionData) {
            const expiryDate = new Date(subscriptionData.expiryDate);
            const daysRemaining = Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24));
            
            DOM.subscriptionStatus.innerHTML = `
                <span class="text-green-600 font-semibold">Active Subscription</span>
                <span class="text-gray-600 text-sm block mt-1">
                    ${daysRemaining > 0 ? 
                        `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining` : 
                        'Expires today'}
                </span>
            `;
            DOM.subscribeButton?.classList.add('hidden');
        } else {
            DOM.subscriptionStatus.innerHTML = `
                <span class="text-red-600 font-semibold">No Active Subscription</span>
                <span class="text-gray-600 text-sm block mt-1">
                    Subscribe to upload property images
                </span>
            `;
            DOM.subscribeButton?.classList.remove('hidden');
        }
    },

    renderPayments(payments) {
        if (!DOM.paymentsTableBody) return;
        
        DOM.paymentsTableBody.innerHTML = '';
        
        if (payments.length === 0) {
            DOM.noPaymentsRow.classList.remove('hidden');
            DOM.loadingPaymentsRow.classList.add('hidden');
            return;
        }
        
        DOM.noPaymentsRow.classList.add('hidden');
        DOM.loadingPaymentsRow.classList.add('hidden');
        
        payments.forEach(payment => {
            const row = document.createElement('tr');
            row.className = 'border-b hover:bg-gray-50';
            row.innerHTML = `
                <td class="py-3 px-4 text-gray-800">${payment.propertyName || 'N/A'}</td>
                <td class="py-3 px-4 text-gray-800">${payment.userName || 'N/A'}</td>
                <td class="py-3 px-4 text-green-600 font-semibold">${Utils.formatCurrency(payment.amount)}</td>
                <td class="py-3 px-4 text-gray-800 capitalize">${payment.type?.replace('_', ' ') || 'N/A'}</td>
                <td class="py-3 px-4 text-gray-600">${Utils.formatDate(payment.paymentDate) || 'N/A'}</td>
            `;
            DOM.paymentsTableBody.appendChild(row);
        });
    }
};

// ========================
// EVENT HANDLERS
// ========================
const EventHandlers = {
    init() {
        this.setupAuthListener();
        this.setupTabNavigation();
        this.setupSubscriptionHandlers();
        this.setupPropertyHandlers();
        this.setupProfileHandlers();
        this.setupPaymentHandlers();
        this.setupLogoutHandler();
    },

    setupAuthListener() {
        auth.onAuthStateChanged(async (user) => {
            if (user) {
                await this.handleUserLogin(user);
            } else {
                this.handleUserLogout();
            }
        });
    },

    async handleUserLogin(user) {
        try {
            AppState.currentUser = {
                id: user.uid,
                email: user.email,
                name: '',
                role: ''
            };

            const userSnapshot = await database.ref(`users/${user.uid}`).once('value');
            const userData = userSnapshot.val();
            
            if (!userData || userData.role !== 'hotelier') {
                throw new Error('Access denied. Hotelier role required.');
            }

            // Update AppState with user data
            AppState.currentUser = { 
                ...AppState.currentUser, 
                ...userData,
                registeredByAgentId: userData.registeredByAgentId || null
            };

            // Render UI
            this.renderUserProfile();
            await this.loadProperties();
            await this.setupSubscriptionStatus();
            await this.loadPayments();
            
            // Activate default tab
            const defaultTabButton = document.querySelector(`.tab-button[data-tab="${AppState.activeTab}"]`);
            if (defaultTabButton) {
                defaultTabButton.click();
            }
            
        } catch (error) {
            console.error("Login error:", error);
            Utils.showToast(error.message, 'error');
            await auth.signOut();
            window.location.href = 'login.html';
        }
    },

    handleUserLogout() {
        window.location.href = 'login.html';
    },

    renderUserProfile() {
        if (!AppState.currentUser) return;
        
        const user = AppState.currentUser;
        
        // Basic profile info
        DOM.profileName.textContent = user.name || 'N/A';
        DOM.profileEmail.textContent = user.email || 'N/A';
        DOM.profilePhoneNumber.textContent = user.phoneNumber || 'N/A';
        DOM.headerhotelName.textContent = user.name || 'Hotel';
        
        // Registration date
        if (user.registrationDate) {
            DOM.profileRegistrationDate.textContent = Utils.formatDate(user.registrationDate);
        } else {
            DOM.profileRegistrationDate.textContent = 'N/A';
        }
        
        // Profile image
        const defaultImage = 'https://cdn.pixabay.com/photo/2016/08/08/09/17/avatar-1577909_1280.png';
        if (user.profilePic) {
            DOM.hotelProfileImage.src = user.profilePic;
            DOM.headerProfilePic.src = user.profilePic;
            
            // Fallback if image fails to load
            DOM.hotelProfileImage.onerror = () => {
                DOM.hotelProfileImage.src = defaultImage;
            };
            DOM.headerProfilePic.onerror = () => {
                DOM.headerProfilePic.src = defaultImage;
            };
        } else {
            DOM.hotelProfileImage.src = defaultImage;
            DOM.headerProfilePic.src = defaultImage;
        }
        
        // Agent info (if applicable)
        if (user.registeredByAgentId) {
            this.loadAgentInfo(user.registeredByAgentId);
        } else {
            DOM.profileRegisteredByAgent.textContent = 'Direct Registration';
        }
    },

    async loadAgentInfo(agentId) {
        try {
            const agentSnapshot = await database.ref(`users/${agentId}`).once('value');
            const agentData = agentSnapshot.val();
            
            if (agentData) {
                DOM.profileRegisteredByAgent.innerHTML = `
                    <span>${agentData.name || 'Unknown Agent'}</span>
                    ${agentData.phoneNumber ? `<br><small class="text-gray-500">${agentData.phoneNumber}</small>` : ''}
                `;
            } else {
                DOM.profileRegisteredByAgent.textContent = 'Agent not found';
            }
        } catch (error) {
            console.error("Error loading agent info:", error);
            DOM.profileRegisteredByAgent.textContent = 'Error loading agent info';
        }
    },

    setupTabNavigation() {
        DOM.tabButtons?.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.dataset.tab;
                AppState.activeTab = targetTab;
                
                // Update UI
                DOM.tabButtons?.forEach(btn => btn.classList.remove('active'));
                DOM.tabContents?.forEach(content => content.classList.add('hidden'));
                
                button.classList.add('active');
                document.getElementById(`${targetTab}-content`)?.classList.remove('hidden');
            });
        });
    },

    setupSubscriptionHandlers() {
        // Subscribe button
        DOM.subscribeButton?.addEventListener('click', () => {
            Utils.toggleModal(DOM.subscriptionPlans, true);
            DOM.paymentMethodSelect.value = '';
            DOM.paystackPaymentBtn.classList.add('hidden');
            DOM.flutterwavePaymentBtn.classList.add('hidden');
        });
        
        // Plan selection
        DOM.planOptions?.forEach(option => {
            option.addEventListener('click', () => {
                DOM.planOptions?.forEach(opt => opt.classList.remove('border-blue-500', 'bg-blue-50'));
                option.classList.add('border-blue-500', 'bg-blue-50');
                AppState.selectedPlan = option.dataset.plan;
                DOM.confirmSubscription?.classList.remove('hidden');
                DOM.paymentMethodSelect?.classList.remove('hidden');
            });
        });
        
        // Payment method selection
        DOM.paymentMethodSelect?.addEventListener('change', (e) => {
            if (e.target.value === 'paystack') {
                DOM.paystackPaymentBtn.classList.remove('hidden');
                DOM.flutterwavePaymentBtn.classList.add('hidden');
            } else if (e.target.value === 'flutterwave') {
                DOM.flutterwavePaymentBtn.classList.remove('hidden');
                DOM.paystackPaymentBtn.classList.add('hidden');
            } else {
                DOM.paystackPaymentBtn.classList.add('hidden');
                DOM.flutterwavePaymentBtn.classList.add('hidden');
            }
        });
        
        // Payment buttons
        DOM.paystackPaymentBtn?.addEventListener('click', () => this.processSubscriptionPayment('paystack'));
        DOM.flutterwavePaymentBtn?.addEventListener('click', () => this.processSubscriptionPayment('flutterwave'));
        
        // Close subscription modal
        document.querySelectorAll('.close-subscription-modal')?.forEach(btn => {
            btn.addEventListener('click', () => {
                Utils.toggleModal(DOM.subscriptionPlans, false);
            });
        });
    },

        async processSubscriptionPayment(paymentMethod) {
        if (!AppState.selectedPlan) {
            Utils.showToast('Please select a subscription plan', 'error');
            return;
        }
        
        try {
            Utils.showToast('Processing payment...', 'info');
            
            // Process payment
            const paymentResult = await PaymentService.processPayment(
                AppState.selectedPlan, 
                paymentMethod
            );
            
            // Only proceed if payment was successful
            if (paymentResult.status === 'completed') {
                // Record subscription
                await SubscriptionService.processSubscriptionPayment(
                    AppState.currentUser.id, 
                    AppState.selectedPlan, 
                    paymentMethod
                );
                
                // Update UI
                Utils.showToast('Subscription successful! You can now upload property images.', 'success');
                Utils.toggleModal(DOM.subscriptionPlans, false);
                await this.setupSubscriptionStatus();
            }
        } catch (error) {
            console.error("Payment processing failed:", error);
            Utils.showToast(error.message || 'Payment failed. Please try again.', 'error');
            
            // Additional error recovery if needed
            if (error.message.includes('window closed')) {
                // Handle case where user closed payment window
                Utils.showToast('Payment was cancelled', 'info');
            }
        }
    },

    async setupSubscriptionStatus() {
        try {
            const { isActive, data } = await SubscriptionService.checkUserSubscription(AppState.currentUser.id);
            UIComponents.renderSubscriptionStatus(isActive, data);
        } catch (error) {
            console.error("Failed to setup subscription status:", error);
            UIComponents.renderSubscriptionStatus(false, null);
        }
    },

    setupPropertyHandlers() {
        // Add Property button
        DOM.addPropertyButton?.addEventListener('click', () => {
            Utils.toggleModal(DOM.addPropertyModal, true);
        });
        
        // Close Add Property modal
        DOM.closeAddPropertyModalButton?.addEventListener('click', () => {
            Utils.toggleModal(DOM.addPropertyModal, false);
            DOM.addPropertyForm.reset();
            AppState.selectedFiles = [];
            DOM.imagePreviewsContainer.innerHTML = '';
            DOM.imageError.classList.add('hidden');
        });
        
        // Image selection
        DOM.selectImagesButton?.addEventListener('click', () => {
            DOM.propertyImageInput.click();
        });
        
        DOM.propertyImageInput?.addEventListener('change', async (event) => {
            AppState.selectedFiles = Array.from(event.target.files).slice(0, MAX_IMAGES);
            if (Utils.validateImageFiles(AppState.selectedFiles)) {
                Utils.displayImagePreviews(AppState.selectedFiles, DOM.imagePreviewsContainer);
            }
        });
        
        // Add Property form submission
        DOM.addPropertyForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleAddProperty();
        });
        
        // Edit Property handlers
        DOM.editSelectImagesButton?.addEventListener('click', () => {
            DOM.editPropertyImageInput.click();
        });
        
        DOM.editPropertyImageInput?.addEventListener('change', async (event) => {
            AppState.editSelectedFiles = Array.from(event.target.files).slice(0, MAX_IMAGES);
            if (Utils.validateImageFiles(AppState.editSelectedFiles, true)) {
                Utils.displayImagePreviews(AppState.editSelectedFiles, DOM.editImagePreviewsContainer, true);
            }
        });
        
        // Close Edit Property modal
        DOM.closeEditPropertyModalButton?.addEventListener('click', () => {
            Utils.toggleModal(DOM.editPropertyModal, false);
            DOM.editPropertyForm.reset();
            AppState.editSelectedFiles = [];
            DOM.editImagePreviewsContainer.innerHTML = '';
            DOM.editImageError.classList.add('hidden');
        });
        
        // Edit Property form submission
        DOM.editPropertyForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleEditProperty();
        });
    },

    async loadProperties() {
        try {
            DOM.loadinghotelProperties?.classList.remove('hidden');
            DOM.nohotelProperties?.classList.add('hidden');
            DOM.hotelPropertiesList.innerHTML = '';
            
            const properties = await PropertyService.getPropertiesByHotel(AppState.currentUser.id);
            AppState.properties = properties;
            
            if (Object.keys(properties).length === 0) {
                DOM.nohotelProperties?.classList.remove('hidden');
            } else {
                Object.entries(properties).forEach(([id, property]) => {
                    const propertyWithId = { ...property, id };
                    DOM.hotelPropertiesList.appendChild(UIComponents.renderPropertyCard(propertyWithId));
                });
            }
            
            DOM.loadinghotelProperties?.classList.add('hidden');
        } catch (error) {
            console.error("Failed to load properties:", error);
            DOM.loadinghotelProperties?.classList.add('hidden');
            DOM.nohotelProperties?.classList.remove('hidden');
            DOM.nohotelProperties.textContent = "Error loading properties";
            Utils.showToast('Failed to load properties', 'error');
        }
    },

    async handleAddProperty() {
        try {
            // Check subscription for image upload
            if (AppState.selectedFiles.length > 0) {
                const { isActive } = await SubscriptionService.checkUserSubscription(AppState.currentUser.id);
                if (!isActive) {
                    Utils.showToast('You need an active subscription to upload images', 'error');
                    return;
                }
            }
            
            // Validate form
            if (!Utils.validateImageFiles(AppState.selectedFiles)) {
                return;
            }
            
            const formData = {
                title: DOM.addPropertyForm.querySelector('#propertyTitle').value,
                description: DOM.addPropertyForm.querySelector('#propertyDescription').value,
                price: parseFloat(DOM.addPropertyForm.querySelector('#propertyPrice').value),
                type: DOM.addPropertyForm.querySelector('#propertyType').value,
                location: DOM.addPropertyForm.querySelector('#propertyLocation').value,
                hotelId: AppState.currentUser.id,
                agentId: AppState.currentUser.registeredByAgentId || null,
                status: 'available'
            };
            
            // Upload images if any
            let images = {};
            if (AppState.selectedFiles.length > 0) {
                images = await PropertyService.uploadImages(AppState.selectedFiles);
            }
            
            // Add property to database
            await PropertyService.addProperty({
                ...formData,
                images
            });
            
            // Reset form and close modal
            DOM.addPropertyForm.reset();
            AppState.selectedFiles = [];
            DOM.imagePreviewsContainer.innerHTML = '';
            Utils.toggleModal(DOM.addPropertyModal, false);
            
            Utils.showToast('Property added successfully!', 'success');
            
            // Reload properties (Firebase listener will handle this automatically)
            
        } catch (error) {
            console.error("Failed to add property:", error);
            Utils.showToast(error.message || 'Failed to add property', 'error');
        }
    },

    async openEditPropertyModal(propertyId) {
        try {
            const property = AppState.properties[propertyId];
            if (!property) throw new Error('Property not found');
            
            AppState.currentPropertyId = propertyId;
            
            // Populate form
            DOM.editPropertyIdInput.value = propertyId;
            DOM.editPropertyForm.querySelector('#editPropertyTitle').value = property.title;
            DOM.editPropertyForm.querySelector('#editPropertyDescription').value = property.description;
            DOM.editPropertyForm.querySelector('#editPropertyPrice').value = property.price;
            DOM.editPropertyForm.querySelector('#editPropertyType').value = property.type;
            DOM.editPropertyForm.querySelector('#editPropertyLocation').value = property.location;
            
            // Handle images
            AppState.editSelectedFiles = [];
            DOM.editImagePreviewsContainer.innerHTML = '';
            
            if (property.images) {
                const imageFiles = await Promise.all(
                    Object.values(property.images)
                        .filter(url => url)
                        .map(async (url, index) => {
                            const response = await fetch(url);
                            const blob = await response.blob();
                            return new File([blob], `image${index + 1}`, { type: blob.type });
                        })
                );
                
                AppState.editSelectedFiles = imageFiles;
                Utils.displayImagePreviews(imageFiles, DOM.editImagePreviewsContainer, true);
            }
            
            Utils.toggleModal(DOM.editPropertyModal, true);
        } catch (error) {
            console.error("Failed to open edit modal:", error);
            Utils.showToast('Failed to load property for editing', 'error');
        }
    },

    async handleEditProperty() {
        try {
            const propertyId = DOM.editPropertyIdInput.value;
            if (!propertyId) throw new Error('Invalid property ID');
            
            // Check subscription for image upload
            if (AppState.editSelectedFiles.length > 0) {
                const { isActive } = await SubscriptionService.checkUserSubscription(AppState.currentUser.id);
                if (!isActive) {
                    Utils.showToast('You need an active subscription to upload images', 'error');
                    return;
                }
            }
            
            // Validate form
            if (!Utils.validateImageFiles(AppState.editSelectedFiles, true)) {
                return;
            }
            
            const formData = {
                title: DOM.editPropertyForm.querySelector('#editPropertyTitle').value,
                description: DOM.editPropertyForm.querySelector('#editPropertyDescription').value,
                price: parseFloat(DOM.editPropertyForm.querySelector('#editPropertyPrice').value),
                type: DOM.editPropertyForm.querySelector('#editPropertyType').value,
                location: DOM.editPropertyForm.querySelector('#editPropertyLocation').value
            };
            
            // Upload new images if any
            let images = {};
            if (AppState.editSelectedFiles.length > 0) {
                images = await PropertyService.uploadImages(AppState.editSelectedFiles);
            }
            
            // Update property in database
            await PropertyService.updateProperty(propertyId, {
                ...formData,
                ...(Object.keys(images).length > 0 && { images }) // Only include images if there are any
            });
            
            // Reset form and close modal
            DOM.editPropertyForm.reset();
            AppState.editSelectedFiles = [];
            DOM.editImagePreviewsContainer.innerHTML = '';
            Utils.toggleModal(DOM.editPropertyModal, false);
            
            Utils.showToast('Property updated successfully!', 'success');
            
        } catch (error) {
            console.error("Failed to update property:", error);
            Utils.showToast(error.message || 'Failed to update property', 'error');
        }
    },

    async deletePropertyHandler(propertyId) {
        try {
            if (!confirm('Are you sure you want to delete this property? This action cannot be undone.')) {
                return;
            }
            
            await PropertyService.deleteProperty(propertyId);
            Utils.showToast('Property deleted successfully!', 'success');
            
        } catch (error) {
            console.error("Failed to delete property:", error);
            Utils.showToast('Failed to delete property', 'error');
        }
    },

    setupProfileHandlers() {
        // Edit Profile button
        DOM.editProfileButton?.addEventListener('click', () => {
            DOM.modalName.value = DOM.profileName.textContent;
            DOM.modalEmail.value = DOM.profileEmail.textContent;
            DOM.modalPhoneNumber.value = DOM.profilePhoneNumber.textContent;
            Utils.toggleModal(DOM.editProfileModal, true);
        });
        
        // Close Edit Profile modal
        DOM.closeEditProfileModalButton?.addEventListener('click', () => {
            Utils.toggleModal(DOM.editProfileModal, false);
        });
        
        // Save Profile changes
        DOM.saveProfileChangesButton?.addEventListener('click', async () => {
            await this.handleProfileUpdate();
        });
        
        // Profile image upload
        DOM.uploadhotelProfileImageButton?.addEventListener('click', () => {
            DOM.hotelProfileImageInput.click();
        });
        
        DOM.hotelProfileImageInput?.addEventListener('change', async (event) => {
            await this.handleProfileImageUpload(event.target.files[0]);
        });
    },

    async handleProfileUpdate() {
        try {
            const updates = {
                name: DOM.modalName.value,
                phoneNumber: DOM.modalPhoneNumber.value
            };
            
            await ProfileService.updateProfile(AppState.currentUser.id, updates);
            
            // Update current user in state
            AppState.currentUser = {
                ...AppState.currentUser,
                ...updates
            };
            
            // Update UI
            this.renderUserProfile();
            Utils.toggleModal(DOM.editProfileModal, false);
            
            Utils.showToast('Profile updated successfully!', 'success');
            
        } catch (error) {
            console.error("Failed to update profile:", error);
            Utils.showToast('Failed to update profile', 'error');
        }
    },

    async handleProfileImageUpload(file) {
        if (!file) return;
        
        try {
            // Validate image
            if (!IMAGE_TYPES.includes(file.type)) {
                throw new Error('Only JPG, PNG, or WEBP images are allowed');
            }
            
            if (file.size > MAX_IMAGE_SIZE) {
                throw new Error(`Image too large (max ${MAX_IMAGE_SIZE/1024/1024}MB)`);
            }
            
            Utils.showToast('Uploading profile image...', 'info');
            
            // Upload image
            const imageUrl = await ProfileService.uploadProfileImage(AppState.currentUser.id, file);
            
            // Update profile
            await ProfileService.updateProfile(AppState.currentUser.id, { profilePic: imageUrl });
            
            // Update current user in state
            AppState.currentUser.profilePic = imageUrl;
            
            // Update UI
            DOM.hotelProfileImage.src = imageUrl;
            DOM.headerProfilePic.src = imageUrl;
            
            Utils.showToast('Profile image updated successfully!', 'success');
            
        } catch (error) {
            console.error("Failed to upload profile image:", error);
            Utils.showToast(error.message || 'Failed to upload profile image', 'error');
        } finally {
            DOM.hotelProfileImageInput.value = '';
        }
    },

    setupPaymentHandlers() {
        // This would be handled by Firebase listeners, but we can add specific handlers if needed
    },

    async loadPayments() {
        try {
            DOM.loadingPaymentsRow?.classList.remove('hidden');
            DOM.noPaymentsRow?.classList.add('hidden');
            DOM.paymentsTableBody.innerHTML = '';
            
            // Get all payments for properties owned by this hotel
            const paymentsRef = database.ref('payments');
            const propertiesRef = database.ref('properties')
                .orderByChild('hotelId')
                .equalTo(AppState.currentUser.id);
            
            const [paymentsSnapshot, propertiesSnapshot] = await Promise.all([
                paymentsRef.once('value'),
                propertiesRef.once('value')
            ]);
            
            const payments = paymentsSnapshot.val() || {};
            const properties = propertiesSnapshot.val() || {};
            
            // Filter payments for this hotel's properties
            const hotelPropertyIds = Object.keys(properties);
            const filteredPayments = Object.entries(payments)
                .filter(([_, payment]) => hotelPropertyIds.includes(payment.propertyId))
                .map(([id, payment]) => ({ id, ...payment }));
            
            if (filteredPayments.length === 0) {
                DOM.noPaymentsRow?.classList.remove('hidden');
                DOM.loadingPaymentsRow?.classList.add('hidden');
                return;
            }
            
            // Get user and property names for each payment
            const paymentDetails = await Promise.all(
                filteredPayments.map(async (payment) => {
                    const [userSnapshot, propertySnapshot] = await Promise.all([
                        database.ref(`users/${payment.userId}`).once('value'),
                        database.ref(`properties/${payment.propertyId}`).once('value')
                    ]);
                    
                    return {
                        ...payment,
                        userName: userSnapshot.val()?.name || 'Unknown User',
                        propertyName: propertySnapshot.val()?.title || 'Unknown Property'
                    };
                })
            );
            
            // Sort by date (newest first)
            paymentDetails.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
            
            // Render payments
            UIComponents.renderPayments(paymentDetails);
            
        } catch (error) {
            console.error("Failed to load payments:", error);
            DOM.loadingPaymentsRow?.classList.add('hidden');
            DOM.noPaymentsRow?.classList.remove('hidden');
            DOM.noPaymentsRow.textContent = "Error loading payments";
            Utils.showToast('Failed to load payment history', 'error');
        }
    },

    setupLogoutHandler() {
        DOM.logoutButton?.addEventListener('click', async () => {
            try {
                await auth.signOut();
                Utils.showToast('Logged out successfully', 'success');
                window.location.href = 'login.html';
            } catch (error) {
                console.error("Logout failed:", error);
                Utils.showToast('Failed to logout', 'error');
            }
        });
    }
};

// ========================
// INITIALIZATION
// ========================
document.addEventListener('DOMContentLoaded', () => {
    // Verify payment SDKs are loaded
    if (!window.PaystackPop && !window.FlutterwaveCheckout) {
        console.warn('Payment gateways not loaded');
    }

    // Initialize event handlers
    EventHandlers.init();
});