// Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyAXsq9svDEd56Ce5noPtIMDueLnyW6Zkxw",
    authDomain: "dnest-realestate.firebaseapp.com",
    databaseURL: "https://dnest-realestate-default-rtdb.firebaseio.com",
    projectId: "dnest-realestate",
    storageBucket: "dnest-realestate.appspot.com",
    messagingSenderId: "10019341610",
    appId: "1:10019341610:web:3bb8ea2af06351db7b4a53"
};

// Initialize Firebase only once
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Firebase service references
const db = firebase.database();
const auth = firebase.auth();

// User state management
let currentUserState = {
    id: null,
    email: null,
    phoneNumber: null,
    balance: 0,
    name: "",
    referredBy: null
};

// Initialize user state from Firebase auth
function initializeUserState() {
    return new Promise((resolve, reject) => {
        auth.onAuthStateChanged((user) => {
            if (user) {
                currentUserState.id = user.uid;
                currentUserState.email = user.email;
                console.log("User authenticated:", user.uid);
                resolve(user);
            } else {
                console.log("No user signed in");
                reject(new Error("No user signed in"));
            }
        });
    });
}

// Payment Manager for Fund Addition
const paymentManager = {
    selectedPaymentMethod: null,
    selectedAmount: 0,

    init: function() {
        this.setupEventListeners();
        console.log("Payment manager initialized");
    },

    setupEventListeners: function() {
        // Add Funds Modal
        const addFundButton = document.getElementById('addFundButton');
        const closeAddFundModalButton = document.getElementById('closeAddFundModalButton');
        const cancelPaymentButton = document.getElementById('cancelPaymentButton');
        const processPaymentButton = document.getElementById('processPaymentButton');
        const addFundModal = document.getElementById('addFundModal');

        console.log("Setting up payment event listeners...");

        // Open Add Funds Modal
        if (addFundButton) {
            console.log("Add fund button found, adding event listener");
            addFundButton.addEventListener('click', () => {
                console.log("Add fund button clicked");
                this.resetPaymentModal();
                modalManager.handleModal(addFundModal, 'open');
            });
        } else {
            console.error("Add fund button not found!");
        }

        // Close Add Funds Modal
        if (closeAddFundModalButton) {
            closeAddFundModalButton.addEventListener('click', () => {
                modalManager.handleModal(addFundModal, 'close');
            });
        }

        // Cancel Payment
        if (cancelPaymentButton) {
            cancelPaymentButton.addEventListener('click', () => {
                modalManager.handleModal(addFundModal, 'close');
            });
        }

        // Process Payment
        if (processPaymentButton) {
            processPaymentButton.addEventListener('click', () => {
                this.processPayment();
            });
        }

        // Quick Amount Buttons
        document.querySelectorAll('.quick-amount-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const amount = e.currentTarget.dataset.amount;
                this.selectAmount(amount);
            });
        });

        // Payment Method Selection
        document.querySelectorAll('.payment-method-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const method = e.currentTarget.dataset.method;
                this.selectPaymentMethod(method);
            });
        });

        // Manual Amount Input
        const fundAmountInput = document.getElementById('fundAmount');
        if (fundAmountInput) {
            fundAmountInput.addEventListener('input', (e) => {
                this.selectedAmount = parseInt(e.target.value) || 0;
                this.updateQuickAmountButtons();
                this.validatePayment();
            });
        }
    },

    resetPaymentModal: function() {
        this.selectedPaymentMethod = null;
        this.selectedAmount = 0;
        
        // Reset UI
        const fundAmountInput = document.getElementById('fundAmount');
        if (fundAmountInput) {
            fundAmountInput.value = '';
        }
        
        document.querySelectorAll('.quick-amount-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.payment-method-card').forEach(card => {
            card.classList.remove('selected');
            const checkIcon = card.querySelector('.fa-check-circle');
            if (checkIcon) {
                checkIcon.classList.add('hidden');
            }
        });
        
        const processPaymentButton = document.getElementById('processPaymentButton');
        if (processPaymentButton) {
            processPaymentButton.disabled = true;
        }
        
        // Hide status messages
        document.getElementById('paymentProgress').classList.add('hidden');
        document.getElementById('paymentSuccess').classList.add('hidden');
        document.getElementById('paymentError').classList.add('hidden');
    },

    selectAmount: function(amount) {
        this.selectedAmount = parseInt(amount);
        
        // Update UI
        const fundAmountInput = document.getElementById('fundAmount');
        if (fundAmountInput) {
            fundAmountInput.value = amount;
        }
        
        document.querySelectorAll('.quick-amount-btn').forEach(btn => {
            if (btn.dataset.amount === amount) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        this.validatePayment();
    },

    updateQuickAmountButtons: function() {
        document.querySelectorAll('.quick-amount-btn').forEach(btn => {
            if (parseInt(btn.dataset.amount) === this.selectedAmount) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    },

    selectPaymentMethod: function(method) {
        this.selectedPaymentMethod = method;
        
        // Update UI
        document.querySelectorAll('.payment-method-card').forEach(card => {
            if (card.dataset.method === method) {
                card.classList.add('selected');
                const checkIcon = card.querySelector('.fa-check-circle');
                if (checkIcon) {
                    checkIcon.classList.remove('hidden');
                }
            } else {
                card.classList.remove('selected');
                const checkIcon = card.querySelector('.fa-check-circle');
                if (checkIcon) {
                    checkIcon.classList.add('hidden');
                }
            }
        });
        
        this.validatePayment();
    },

    validatePayment: function() {
        const processButton = document.getElementById('processPaymentButton');
        if (processButton) {
            const isValid = this.selectedAmount >= 1000 && this.selectedPaymentMethod;
            processButton.disabled = !isValid;
        }
    },

    processPayment: function() {
        if (!this.selectedPaymentMethod || this.selectedAmount < 1000) {
            this.showError('Invalid payment details', 'Please select a valid amount and payment method.');
            return;
        }

        if (!currentUserState.id) {
            this.showError('Authentication required', 'Please log in to add funds.');
            return;
        }

        // Show payment progress
        this.showPaymentProgress();

        // Process based on selected method
        if (this.selectedPaymentMethod === 'paystack') {
            this.processPaystackPayment();
        } else if (this.selectedPaymentMethod === 'flutterwave') {
            this.processFlutterwavePayment();
        }
    },

    processPaystackPayment: function() {
        const handler = PaystackPop.setup({
            key: 'pk_test_5c3443e98232ca8df9862d6fea8c7746ac4331d9', // Replace with your Paystack public key --pk_live_b8c8a7115a5a6fa705665a973bde9b17385b48a6
            email: currentUserState.email,
            amount: this.selectedAmount * 100, // Convert to kobo
            currency: 'NGN',
            ref: 'DNEST-FUND-' + Math.floor((Math.random() * 1000000000) + 1),
            metadata: {
                custom_fields: [
                    {
                        display_name: "User ID",
                        variable_name: "user_id",
                        value: currentUserState.id
                    },
                    {
                        display_name: "Transaction Type",
                        variable_name: "transaction_type",
                        value: "wallet_funding"
                    }
                ]
            },
            callback: (response) => {
                this.handlePaymentSuccess(response.reference, 'paystack');
            },
            onClose: () => {
                this.hidePaymentProgress();
                this.showError('Payment Cancelled', 'You cancelled the payment process.');
            }
        });
        
        handler.openIframe();
    },

    processFlutterwavePayment: function() {
        FlutterwaveCheckout({
            public_key: "FLWPUBK_TEST-ca4000f7713d5a0299d842d7938572eb-X", // Replace with your Flutterwave public key--FLWPUBK-e950083d3aaa6d93e1e3c0a80391a043-X
            tx_ref: "DNEST-FUND-" + Math.floor((Math.random() * 1000000000) + 1),
            amount: this.selectedAmount,
            currency: "NGN",
            payment_options: "card, banktransfer, ussd",
            customer: {
                email: currentUserState.email,
                phone_number: currentUserState.phoneNumber,
                name: currentUserState.name
            },
            customizations: {
                title: "Dnest Wallet Funding",
                description: `Wallet top-up of ₦${this.selectedAmount}`,
                logo: "logo.jpg",
            },
            callback: (response) => {
                this.handlePaymentSuccess(response.tx_ref, 'flutterwave');
            },
            onclose: () => {
                this.hidePaymentProgress();
                this.showError('Payment Cancelled', 'You cancelled the payment process.');
            }
        });
    },

    handlePaymentSuccess: async function(reference, gateway) {
        try {
            // Update payment progress
            document.getElementById('paymentStatusText').textContent = 'Updating your wallet...';
            document.getElementById('paymentProgressBar').style.width = '75%';

            // Update user balance in Firebase
            const userRef = db.ref(`users/${currentUserState.id}`);
            const newBalance = (currentUserState.balance || 0) + this.selectedAmount;
            
            await userRef.update({
                balance: newBalance
            });

            // Update local user state
            currentUserState.balance = newBalance;

            // Record transaction
            const transactionRef = db.ref('wallet_transactions').push();
            await transactionRef.set({
                id: transactionRef.key,
                userId: currentUserState.id,
                amount: this.selectedAmount,
                type: 'funding',
                status: 'completed',
                paymentGateway: gateway,
                paymentReference: reference,
                previousBalance: currentUserState.balance - this.selectedAmount,
                newBalance: newBalance,
                timestamp: new Date().toISOString()
            });

            // Complete payment progress
            document.getElementById('paymentProgressBar').style.width = '100%';
            
            setTimeout(() => {
                this.showPaymentSuccess();
                this.updateUserBalanceDisplay();
            }, 1000);

        } catch (error) {
            console.error('Error updating wallet:', error);
            this.showError('Wallet Update Failed', 'Payment was successful but we could not update your wallet. Please contact support.');
        }
    },

    showPaymentProgress: function() {
        document.getElementById('paymentProgress').classList.remove('hidden');
        document.getElementById('paymentSuccess').classList.add('hidden');
        document.getElementById('paymentError').classList.add('hidden');
        document.getElementById('paymentProgressBar').style.width = '25%';
    },

    hidePaymentProgress: function() {
        document.getElementById('paymentProgress').classList.add('hidden');
    },

    showPaymentSuccess: function() {
        document.getElementById('paymentProgress').classList.add('hidden');
        document.getElementById('paymentSuccess').classList.remove('hidden');
        
        // Auto-close modal after 3 seconds
        setTimeout(() => {
            const addFundModal = document.getElementById('addFundModal');
            modalManager.handleModal(addFundModal, 'close');
        }, 3000);
    },

    showError: function(title, message) {
        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('paymentError').classList.remove('hidden');
        document.getElementById('paymentProgress').classList.add('hidden');
    },

    updateUserBalanceDisplay: function() {
        const userBalanceElement = document.getElementById('userBalance');
        if (userBalanceElement) {
            userBalanceElement.textContent = `₦${currentUserState.balance.toLocaleString()}`;
        }
    }
};

const utils = {
  formatCurrency: (amount) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2
    }).format(amount || 0);
  },

  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
};

// Modal Manager
const modalManager = {
  handleModal: (modal, action) => {
    if (action === 'open') {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    } else if (action === 'close') {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  }
};

// --- User Profile Management ---
const userProfile = {
    displayUserInfo: async () => {
        if (!currentUserState.id) {
            console.warn("No current user ID. Cannot display user info.");
            userProfile.displayDefaultUserInfo();
            return;
        }

        try {
            // Show loader while fetching data
            userProfile.showProfileLoader();

            const snapshot = await db.ref(`users/${currentUserState.id}`).once('value');
            const userData = snapshot.val();

            if (!userData) {
                console.log("User data not found in DB for ID:", currentUserState.id, "displaying default info.");
                userProfile.displayDefaultUserInfo();
                return;
            }

            // Update user state
            currentUserState = {
                ...currentUserState,
                name: userData.username || 'Not available',
                email: userData.email || 'Not available',
                phoneNumber: userData.phoneNumber || 'Not available',
                balance: userData.balance || 0,
                referredBy: userData.referredBy || null
            };

            // Update UI
            const userBalanceElement = document.getElementById('userBalance');
            if (userBalanceElement) {
                userBalanceElement.textContent = utils.formatCurrency(currentUserState.balance);
            }

            const profileDetailsDiv = document.getElementById('profileDetails');
            if (profileDetailsDiv) {
                profileDetailsDiv.innerHTML = userProfile.generateProfileHTML(userData);
            }

            await imageHandler.loadClientProfileImage();
            
            // Hide loader after content is loaded
            userProfile.hideProfileLoader();
            
            // Check if profile image is set, if not, show the set profile image modal
            if (!userData.profileImageBase64) {
                const setProfileImageModal = document.getElementById('setProfileImageModal');
                if (setProfileImageModal) {
                    modalManager.handleModal(setProfileImageModal, 'open');
                }
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            userProfile.displayDefaultUserInfo();
            userProfile.hideProfileLoader();
        }
    },

    showProfileLoader: () => {
        const profileDetailsDiv = document.getElementById('profileDetails');
        if (profileDetailsDiv) {
            profileDetailsDiv.innerHTML = `
                <div class="flex justify-center items-center py-12">
                    <div class="text-center">
                        <div class="loader mx-auto mb-4"></div>
                        <p class="text-gray-600">Loading profile information...</p>
                    </div>
                </div>
            `;
        }
        
        const profileImageContainer = document.getElementById('profileImageContainer');
        if (profileImageContainer) {
            profileImageContainer.innerHTML = `
                <div class="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300 shadow-md">
                    <div class="loader"></div>
                </div>
            `;
        }
    },

    hideProfileLoader: () => {
        // Loader is automatically replaced when content loads
    },

    generateProfileHTML: (userData) => {
        return `
            <div class="profile-detail-item flex justify-between items-center p-4 border-b border-gray-200">
                <div class="flex items-center">
                    <i class="fas fa-user text-blue-500 mr-3"></i>
                    <div>
                        <p class="text-sm font-medium text-gray-500">Full Name</p>
                        <p class="text-lg font-semibold">${userData.username || 'Not available'}</p>
                    </div>
                </div>
            </div>
            <div class="profile-detail-item flex justify-between items-center p-4 border-b border-gray-200">
                <div class="flex items-center">
                    <i class="fas fa-envelope text-blue-500 mr-3"></i>
                    <div>
                        <p class="text-sm font-medium text-gray-500">Email Address</p>
                        <p class="text-lg font-semibold">${userData.email || 'Not available'}</p>
                    </div>
                </div>
            </div>
            <div class="profile-detail-item flex justify-between items-center p-4 border-b border-gray-200">
                <div class="flex items-center">
                    <i class="fas fa-phone text-blue-500 mr-3"></i>
                    <div>
                        <p class="text-sm font-medium text-gray-500">Phone Number</p>
                        <p class="text-lg font-semibold">${userData.phoneNumber || 'Not available'}</p>
                    </div>
                </div>
            </div>
            <div class="profile-detail-item flex justify-between items-center p-4">
                <div class="flex items-center">
                    <i class="fas fa-user-tag text-blue-500 mr-3"></i>
                    <div>
                        <p class="text-sm font-medium text-gray-500">Role</p>
                        <p class="text-lg font-semibold">${userData.role || 'Not available'}</p>
                    </div>
                </div>
            </div>
        `;
    },

    displayDefaultUserInfo: () => {
        const userBalanceElement = document.getElementById('userBalance');
        if (userBalanceElement) {
            userBalanceElement.textContent = utils.formatCurrency(0);
        }
        const profileDetailsDiv = document.getElementById('profileDetails');
        if (profileDetailsDiv) {
            profileDetailsDiv.innerHTML = `
                <div class="p-4 text-center">
                    <p class="text-red-500">Unable to load profile information</p>
                </div>
            `;
        }
        imageHandler.displayProfileImagePlaceholder();
    },

    generateReferralLink: () => {
        if (!currentUserState.id) return '';
        const refLink = `${window.location.origin}/register.html?ref=${currentUserState.id}`;
        
        // Store the referral link in localStorage for later use
        localStorage.setItem('referralLink', refLink);
        
        return refLink;
    },

    setupReferralSystem: () => {
        // Show referral modal
        const openReferralModalButton = document.getElementById('openReferralModal');
        const closeReferralModalButton = document.getElementById('closeReferralModal');
        const referralLinkInput = document.getElementById('referralLinkInput');
        const copyReferralLinkButton = document.getElementById('copyReferralLink');
        const referralBonusInfo = document.getElementById('referralBonusInfo');
        const referralModal = document.getElementById('referralModal');

        if (openReferralModalButton) {
            openReferralModalButton.addEventListener('click', () => {
                const referralLink = userProfile.generateReferralLink();
                if (referralLinkInput) {
                    referralLinkInput.value = referralLink;
                }
                if (referralBonusInfo) {
                    referralBonusInfo.innerHTML = `
                        <p class="font-semibold">Earn 5% commission on:</p>
                        <ul class="list-disc pl-5 mt-2 space-y-1">
                            <li>Agent fees from referred users</li>
                            <li>Property purchases by referred users</li>
                            <li>Rental payments by referred users</li>
                        </ul>
                        <p class="mt-3 text-green-600 font-medium">Commission is automatically added to your wallet!</p>
                    `;
                }
                modalManager.handleModal(referralModal, 'open');
            });
        }

        // Close referral modal
        if (closeReferralModalButton) {
            closeReferralModalButton.addEventListener('click', () => {
                modalManager.handleModal(referralModal, 'close');
            });
        }

        // Copy referral link
        if (copyReferralLinkButton) {
            copyReferralLinkButton.addEventListener('click', () => {
                if (referralLinkInput) {
                    referralLinkInput.select();
                    document.execCommand('copy');
                    
                    // Show success message
                    const originalText = copyReferralLinkButton.innerHTML;
                    copyReferralLinkButton.innerHTML = '<i class="fas fa-check mr-2"></i>Copied!';
                    copyReferralLinkButton.classList.remove('bg-blue-600', 'hover:bg-blue-700');
                    copyReferralLinkButton.classList.add('bg-green-600', 'hover:bg-green-700');
                    
                    setTimeout(() => {
                        copyReferralLinkButton.innerHTML = originalText;
                        copyReferralLinkButton.classList.remove('bg-green-600', 'hover:bg-green-700');
                        copyReferralLinkButton.classList.add('bg-blue-600', 'hover:bg-blue-700');
                    }, 2000);
                }
            });
        }
    }
};

// --- Image Handling ---
const imageHandler = {
    displayProfileImagePlaceholder: () => {
        const profileImageContainer = document.getElementById('profileImageContainer');
        if (profileImageContainer) {
            profileImageContainer.innerHTML = `
                <div class="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300 shadow-md">
                    <div class="text-center">
                        <i class="fas fa-user text-gray-500 text-4xl mb-2"></i>
                        <span class="text-gray-500 text-sm block">No Profile Image</span>
                    </div>
                </div>
            `;
        }
    },

    handleProfileImageUpload: async (file) => {
        if (!file || !currentUserState.id) {
            alert("Please log in to upload your profile image.");
            return;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert("Please select a valid image file (JPEG, PNG, GIF).");
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert("Please select an image smaller than 5MB.");
            return;
        }

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onloadstart = () => {
                // Show loading state
                const profileImageContainer = document.getElementById('profileImageContainer');
                if (profileImageContainer) {
                    profileImageContainer.innerHTML = `
                        <div class="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300 shadow-md">
                            <div class="loader"></div>
                        </div>
                    `;
                }
            };
            
            reader.onloadend = async () => {
                try {
                    const base64String = reader.result;
                    
                    // Update profile image in database
                    await db.ref(`users/${currentUserState.id}`).update({
                        profileImageBase64: base64String,
                        profileImageUpdated: firebase.database.ServerValue.TIMESTAMP
                    });

                    // Update UI immediately
                    const profileImageContainer = document.getElementById('profileImageContainer');
                    if (profileImageContainer) {
                        profileImageContainer.innerHTML = `
                            <img id="clientProfileImage" src="${base64String}" alt="Client Profile"
                                 class="w-32 h-32 rounded-full object-cover border-4 border-blue-200 shadow-md">
                        `;
                    }
                    
                    // Close the set profile image modal if it's open
                    const setProfileImageModal = document.getElementById('setProfileImageModal');
                    if (setProfileImageModal) {
                        modalManager.handleModal(setProfileImageModal, 'close');
                    }
                    
                    console.log("Profile image updated successfully");
                    resolve(base64String);
                } catch (error) {
                    console.error("Error uploading profile image:", error);
                    imageHandler.displayProfileImagePlaceholder();
                    reject(error);
                }
            };
            
            reader.onerror = () => {
                imageHandler.displayProfileImagePlaceholder();
                reject(new Error("Failed to read image file"));
            };
            
            reader.readAsDataURL(file);
        });
    },

    loadClientProfileImage: async () => {
        const profileImageContainer = document.getElementById('profileImageContainer');
        if (!currentUserState.id || !profileImageContainer) return;

        try {
            const snapshot = await db.ref(`users/${currentUserState.id}/profileImageBase64`).once('value');
            const base64Image = snapshot.val();
            
            if (base64Image) {
                profileImageContainer.innerHTML = `
                    <img id="clientProfileImage" src="${base64Image}" alt="Client Profile"
                         class="w-32 h-32 rounded-full object-cover border-4 border-blue-200 shadow-md">
                `;
            } else {
                imageHandler.displayProfileImagePlaceholder();
            }
        } catch (error) {
            console.error("Error loading profile image:", error);
            imageHandler.displayProfileImagePlaceholder();
        }
    }
};

// --- Profile Editing Functionality ---
const profileEditor = {
    openEditModal: () => {
        const editProfileModal = document.getElementById('editProfileModal');
        if (!editProfileModal) return;

        // Populate current values
        const usernameInput = document.getElementById('modalUsername');
        const emailInput = document.getElementById('modalEmail');
        const phoneInput = document.getElementById('modalPhoneNumber');

        if (usernameInput) usernameInput.value = currentUserState.name || '';
        if (emailInput) emailInput.value = currentUserState.email || '';
        if (phoneInput) phoneInput.value = currentUserState.phoneNumber || '';

        modalManager.handleModal(editProfileModal, 'open');
    },

    openPasswordModal: () => {
        const passwordModal = document.getElementById('changePasswordModal');
        if (!passwordModal) return;

        // Clear password fields
        const currentPasswordInput = document.getElementById('currentPassword');
        const newPasswordInput = document.getElementById('newPassword');
        const confirmPasswordInput = document.getElementById('confirmPassword');

        if (currentPasswordInput) currentPasswordInput.value = '';
        if (newPasswordInput) newPasswordInput.value = '';
        if (confirmPasswordInput) confirmPasswordInput.value = '';

        modalManager.handleModal(passwordModal, 'open');
    },

    saveProfileChanges: async () => {
        if (!currentUserState.id) {
            alert("Please log in to update your profile.");
            return;
        }

        const username = document.getElementById('modalUsername')?.value.trim();
        const email = document.getElementById('modalEmail')?.value.trim();
        const phone = document.getElementById('modalPhoneNumber')?.value.trim();

        // Basic validation
        if (!username) {
            alert("Please enter a username.");
            return;
        }

        if (!email || !utils.isValidEmail(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        try {
            // Show loading state
            const saveButton = document.getElementById('saveProfileChangesButton');
            const originalText = saveButton.innerHTML;
            saveButton.innerHTML = '<span class="loader"></span> Saving...';
            saveButton.disabled = true;

            const updates = {
                username: username,
                email: email,
                phoneNumber: phone
            };

            await db.ref(`users/${currentUserState.id}`).update(updates);

            // Update current user state
            currentUserState.name = username;
            currentUserState.email = email;
            currentUserState.phoneNumber = phone;

            // Refresh the profile display
            await userProfile.displayUserInfo();

            // Close the modal
            const editProfileModal = document.getElementById('editProfileModal');
            if (editProfileModal) {
                modalManager.handleModal(editProfileModal, 'close');
            }

            // Restore button state
            saveButton.innerHTML = originalText;
            saveButton.disabled = false;

            alert("Profile updated successfully!");
        } catch (error) {
            console.error("Error updating profile:", error);
            
            // Restore button state
            const saveButton = document.getElementById('saveProfileChangesButton');
            saveButton.innerHTML = 'Save Changes';
            saveButton.disabled = false;
            
            alert("Failed to update profile. Please try again.");
        }
    },

    changePassword: async () => {
        if (!currentUserState.id || !currentUserState.email) {
            alert("Please log in to change your password.");
            return;
        }

        const currentPassword = document.getElementById('currentPassword')?.value;
        const newPassword = document.getElementById('newPassword')?.value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;

        // Validation
        if (!currentPassword || !newPassword || !confirmPassword) {
            alert("Please fill in all password fields.");
            return;
        }

        if (newPassword !== confirmPassword) {
            alert("New passwords do not match.");
            return;
        }

        if (newPassword.length < 6) {
            alert("New password must be at least 6 characters long.");
            return;
        }

        try {
            // Show loading state
            const changeButton = document.getElementById('changePasswordButton');
            const originalText = changeButton.innerHTML;
            changeButton.innerHTML = '<span class="loader"></span> Changing...';
            changeButton.disabled = true;

            // Reauthenticate user
            const user = firebase.auth().currentUser;
            const credential = firebase.auth.EmailAuthProvider.credential(
                currentUserState.email, 
                currentPassword
            );

            await user.reauthenticateWithCredential(credential);
            
            // Update password
            await user.updatePassword(newPassword);

            // Close the modal
            const passwordModal = document.getElementById('changePasswordModal');
            if (passwordModal) {
                modalManager.handleModal(passwordModal, 'close');
            }

            // Restore button state
            changeButton.innerHTML = originalText;
            changeButton.disabled = false;

            alert("Password changed successfully!");
        } catch (error) {
            console.error("Error changing password:", error);
            
            // Restore button state
            const changeButton = document.getElementById('changePasswordButton');
            changeButton.innerHTML = 'Change Password';
            changeButton.disabled = false;

            let errorMessage = "Failed to change password. ";
            if (error.code === 'auth/wrong-password') {
                errorMessage += "Current password is incorrect.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage += "New password is too weak.";
            } else {
                errorMessage += "Please try again.";
            }
            
            alert(errorMessage);
        }
    }
};

// Setup profile-specific event listeners
function setupProfileEventListeners() {
    // Profile image upload
    const uploadClientProfileImageButton = document.getElementById('uploadClientProfileImageButton');
    const clientProfileImageInput = document.getElementById('clientProfileImageInput');

    if (uploadClientProfileImageButton && clientProfileImageInput) {
        uploadClientProfileImageButton.addEventListener('click', () => {
            clientProfileImageInput.click();
        });

        clientProfileImageInput.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file) return;

            try {
                await imageHandler.handleProfileImageUpload(file);
                console.log('Profile image uploaded successfully');
            } catch (error) {
                console.error("Failed to upload image:", error);
                alert("Failed to upload image. Please try again.");
            }
        });
    }

    // Edit profile button
    const editProfileButton = document.getElementById('editProfileButton');
    if (editProfileButton) {
        editProfileButton.addEventListener('click', profileEditor.openEditModal);
    }

    // Change password button
    const changePasswordButton = document.getElementById('changePasswordButton');
    if (changePasswordButton) {
        changePasswordButton.addEventListener('click', profileEditor.changePassword);
    }

    // Open change password modal button
    const openChangePasswordButton = document.getElementById('openChangePasswordButton');
    if (openChangePasswordButton) {
        openChangePasswordButton.addEventListener('click', profileEditor.openPasswordModal);
    }

    // Save profile changes button
    const saveProfileChangesButton = document.getElementById('saveProfileChangesButton');
    if (saveProfileChangesButton) {
        saveProfileChangesButton.addEventListener('click', profileEditor.saveProfileChanges);
    }

    // Cancel edit button
    const cancelEditButton = document.getElementById('cancelEditProfile');
    if (cancelEditButton) {
        cancelEditButton.addEventListener('click', () => {
            const editProfileModal = document.getElementById('editProfileModal');
            if (editProfileModal) {
                modalManager.handleModal(editProfileModal, 'close');
            }
        });
    }

    // Cancel password change button
    const cancelPasswordButton = document.getElementById('cancelPasswordChange');
    if (cancelPasswordButton) {
        cancelPasswordButton.addEventListener('click', () => {
            const passwordModal = document.getElementById('changePasswordModal');
            if (passwordModal) {
                modalManager.handleModal(passwordModal, 'close');
            }
        });
    }
    
    // Set profile image modal
    const uploadSetProfileImageButton = document.getElementById('uploadSetProfileImageButton');
    const setProfileImageInput = document.getElementById('setProfileImageInput');
    const skipSetProfileImageButton = document.getElementById('skipSetProfileImageButton');
    const closeSetProfileImageModalButton = document.getElementById('closeSetProfileImageModal');
    const setProfileImageModal = document.getElementById('setProfileImageModal');

    if (uploadSetProfileImageButton && setProfileImageInput) {
        uploadSetProfileImageButton.addEventListener('click', () => {
            setProfileImageInput.click();
        });

        setProfileImageInput.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file) return;

            try {
                await imageHandler.handleProfileImageUpload(file);
                console.log('Profile image set successfully');
            } catch (error) {
                console.error("Failed to set profile image:", error);
                alert("Failed to set profile image. Please try again.");
            }
        });
    }

    if (skipSetProfileImageButton && setProfileImageModal) {
        skipSetProfileImageButton.addEventListener('click', () => {
            modalManager.handleModal(setProfileImageModal, 'close');
        });
    }

    if (closeSetProfileImageModalButton && setProfileImageModal) {
        closeSetProfileImageModalButton.addEventListener('click', () => {
            modalManager.handleModal(setProfileImageModal, 'close');
        });
    }

    // Close edit profile modal with X button
    const closeEditProfileModalButton = document.getElementById('closeEditProfileModal');
    if (closeEditProfileModalButton) {
        closeEditProfileModalButton.addEventListener('click', () => {
            const editProfileModal = document.getElementById('editProfileModal');
            if (editProfileModal) {
                modalManager.handleModal(editProfileModal, 'close');
            }
        });
    }

    // Close password modal with X button
    const closePasswordModalButton = document.getElementById('closePasswordModal');
    if (closePasswordModalButton) {
        closePasswordModalButton.addEventListener('click', () => {
            const passwordModal = document.getElementById('changePasswordModal');
            if (passwordModal) {
                modalManager.handleModal(passwordModal, 'close');
            }
        });
    }

    // Close referral modal with X button
    const closeReferralModalButton = document.getElementById('closeReferralModal');
    if (closeReferralModalButton) {
        closeReferralModalButton.addEventListener('click', () => {
            const referralModal = document.getElementById('referralModal');
            if (referralModal) {
                modalManager.handleModal(referralModal, 'close');
            }
        });
    }
}

// Initialize the profile page
document.addEventListener('DOMContentLoaded', async () => {
    console.log("Initializing profile page...");
    
    try {
        // Initialize user state first
        await initializeUserState();
        console.log("User state initialized:", currentUserState.id);
        
        // Initialize profile functionality
        await userProfile.displayUserInfo();
        userProfile.setupReferralSystem();
        setupProfileEventListeners();
        
        // Initialize payment manager
        paymentManager.init();
        
        console.log("Profile page initialized successfully");
    } catch (error) {
        console.error("Error initializing profile page:", error);
        userProfile.displayDefaultUserInfo();
        
        // Still set up event listeners even if user is not authenticated
        setupProfileEventListeners();
        paymentManager.init();
    }
});

// Error handling for missing dependencies
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    
    // Check if Firebase is available
    if (typeof firebase === 'undefined') {
        console.error('Firebase is not loaded');
        alert('Firebase not loaded. Please check your internet connection.');
        return;
    }
    
    // Check if database is available
    if (typeof db === 'undefined') {
        console.error('Firebase Database is not initialized');
        alert('Database not available. Please refresh the page.');
        return;
    }
});