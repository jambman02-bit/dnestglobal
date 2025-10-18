// --- Main Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // Update user state
            currentUserState.id = user.uid;
            currentUserState.email = user.email;
            currentUserState.phoneNumber = user.phoneNumber || 'Not available';
            
            // Attempt to get user's phone number and name from Firebase DB
            const userDbRef = db.ref(`users/${user.uid}`);
            try {
                const userSnapshot = await userDbRef.once('value');
                const userDataFromDb = userSnapshot.val();
                if (userDataFromDb) {
                    currentUserState.name = userDataFromDb.username || user.displayName;
                    currentUserState.phoneNumber = userDataFromDb.phoneNumber || user.phoneNumber;
                    currentUserState.referredBy = userDataFromDb.referredBy || null;
                }
                console.log("Auth state changed. Current user state:", currentUserState);
            } catch (error) {
                console.error("Error fetching user data from DB during auth state change:", error);
            }

            // Verify user role
            const sessionRole = sessionStorage.getItem('role');
            if (sessionRole !== 'client') {
                alert("Access Denied: You are not authorized as a client. Please log in with a client account.");
                await auth.signOut();
                window.location.href = '../login.html';
                return;
            }

            // Initialize the dashboard based on current page
            // Use setTimeout to ensure all scripts are loaded
            setTimeout(() => {
                initializePage();
            }, 100);

        } else {
            // Not logged in, redirect to login page
            console.log("User not logged in. Redirecting to login.html");
            window.location.href = 'login.html';
        }
    });
});

// Initialize page-specific functionality
function initializePage() {
    const currentPage = window.location.pathname.split('/').pop();
    console.log("Initializing page:", currentPage);
    
    switch(currentPage) {
        case 'index.html':
        case '':
            // Load home page scripts
            initializeHomePage();
            break;
            
        case 'payments.html':
            // Load payments page scripts
            initializePaymentsPage();
            break;
            
        case 'property.html':
            // Load property page scripts
            initializePropertyPage();
            break;
            
        case 'profile.html':
            // Load profile page scripts
            initializeProfilePage();
            break;
            
        case 'messages.html':
            // Load messages page scripts
            initializeMessagesPage();
            break;
            
        case 'notifications.html':
            // Load notifications page scripts
            initializeNotificationsPage();
            break;
    }
    
    // Setup common event listeners
    setupCommonEventListeners();
    
    // Display username
    displayUsername();
}

// Page-specific initialization functions
function initializeHomePage() {
    console.log("Initializing home page...");
    
    // Check if propertyManager is available and has the required methods
    if (typeof propertyManager !== 'undefined' && propertyManager.fetchAndDisplayProperties) {
        console.log("propertyManager found, initializing home page...");
        propertyManager.fetchAndDisplayProperties();
        
        // Initialize search and filters if available
        if (propertyManager.initSearchAndFilters) {
            propertyManager.initSearchAndFilters();
        }
        
        // Initialize property type toggle if available
        if (propertyManager.initPropertyTypeToggle) {
            propertyManager.initPropertyTypeToggle();
        }
        
        // Setup property action modals
        setupPropertyActionModals();
    } else {
        console.warn("propertyManager not available, retrying in 500ms...");
        // Retry after a short delay
        setTimeout(() => {
            if (typeof propertyManager !== 'undefined' && propertyManager.fetchAndDisplayProperties) {
                propertyManager.fetchAndDisplayProperties();
                if (propertyManager.initSearchAndFilters) {
                    propertyManager.initSearchAndFilters();
                }
                if (propertyManager.initPropertyTypeToggle) {
                    propertyManager.initPropertyTypeToggle();
                }
                setupPropertyActionModals();
            } else {
                console.error("propertyManager still not available after retry");
            }
        }, 500);
    }
}

function initializePaymentsPage() {
    console.log("Initializing payments page...");
    
    if (typeof transactionManager !== 'undefined' && transactionManager.fetchRecentTransactions) {
        transactionManager.fetchRecentTransactions();
        
        // Also fetch active properties if the method exists
        if (transactionManager.fetchActiveProperties) {
            transactionManager.fetchActiveProperties();
        }
    } else {
        console.warn("transactionManager not available, retrying...");
        setTimeout(() => {
            if (typeof transactionManager !== 'undefined' && transactionManager.fetchRecentTransactions) {
                transactionManager.fetchRecentTransactions();
                if (transactionManager.fetchActiveProperties) {
                    transactionManager.fetchActiveProperties();
                }
            }
        }, 500);
    }
}

function initializePropertyPage() {
    console.log("Initializing property page...");
    
    if (typeof myPropertiesManager !== 'undefined' && myPropertiesManager.fetchUserProperties) {
        myPropertiesManager.fetchUserProperties();
        
        if (myPropertiesManager.initPropertyTypeFilter) {
            myPropertiesManager.initPropertyTypeFilter();
        }
        
        setupPropertyEventListeners();
    } else {
        console.warn("myPropertiesManager not available, retrying...");
        setTimeout(() => {
            if (typeof myPropertiesManager !== 'undefined' && myPropertiesManager.fetchUserProperties) {
                myPropertiesManager.fetchUserProperties();
                if (myPropertiesManager.initPropertyTypeFilter) {
                    myPropertiesManager.initPropertyTypeFilter();
                }
                setupPropertyEventListeners();
            }
        }, 500);
    }
}

function initializeProfilePage() {
    console.log("Initializing profile page...");
    
    if (typeof userProfile !== 'undefined' && userProfile.displayUserInfo) {
        userProfile.displayUserInfo();
        
        if (userProfile.setupReferralSystem) {
            userProfile.setupReferralSystem();
        }
    }
    
    if (typeof imageHandler !== 'undefined' && imageHandler.loadClientProfileImage) {
        imageHandler.loadClientProfileImage();
    }
    
    setupProfileEventListeners();
}

function initializeMessagesPage() {
    console.log("Initializing messages page...");
    // Messages functionality would go here
}

function initializeNotificationsPage() {
    console.log("Initializing notifications page...");
    // Notifications functionality would go here
}

// Setup event listeners common to all pages
function setupCommonEventListeners() {
    console.log("Setting up common event listeners...");
    
    // Logout functionality
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            try {
                await auth.signOut();
                sessionStorage.clear();
                window.location.href = '../index.html';
            } catch (error) {
                console.error("Error during logout:", error);
                alert("Logout failed. Please try again.");
            }
        });
    }
}

// Display username function
function displayUsername() {
    // 1. Get the username from sessionStorage
    const username = sessionStorage.getItem('username');

    // 2. Get the HTML element where the username should be displayed
    const usernameDisplay = document.getElementById('username');

    // 3. Check if the username exists and the element is found
    if (username && usernameDisplay) {
        // Use the stored username
        usernameDisplay.textContent = username;
    } else if (usernameDisplay) {
        // If username is not found in session, use current user state
        usernameDisplay.textContent = currentUserState.name || 'Guest'; 
        console.warn('Username not found in sessionStorage, using user state.');
    }
}

// Setup property action modals (for home page)
function setupPropertyActionModals() {
    console.log("Setting up property action modals...");
    
    // Close property action modal
    const closePropertyActionModalButton = document.getElementById('closePropertyActionModalButton');
    const propertyActionModal = document.getElementById('propertyActionModal');
    
    if (closePropertyActionModalButton && propertyActionModal) {
        closePropertyActionModalButton.addEventListener('click', () => {
            if (typeof modalManager !== 'undefined' && modalManager.handleModal) {
                modalManager.handleModal(propertyActionModal, 'close');
            } else {
                // Fallback
                propertyActionModal.classList.add('hidden');
                setTimeout(() => {
                    propertyActionModal.style.display = 'none';
                }, 300);
            }
        });
        
        propertyActionModal.addEventListener('click', (e) => {
            if (e.target === propertyActionModal) {
                if (typeof modalManager !== 'undefined' && modalManager.handleModal) {
                    modalManager.handleModal(propertyActionModal, 'close');
                } else {
                    propertyActionModal.classList.add('hidden');
                    setTimeout(() => {
                        propertyActionModal.style.display = 'none';
                    }, 300);
                }
            }
        });
    }

    // Close payment gateway modal
    const closePaymentGatewayModalButton = document.getElementById('closePaymentGatewayModalButton');
    const paymentGatewayModal = document.getElementById('paymentGatewayModal');
    
    if (closePaymentGatewayModalButton && paymentGatewayModal) {
        closePaymentGatewayModalButton.addEventListener('click', () => {
            if (typeof modalManager !== 'undefined' && modalManager.handleModal) {
                modalManager.handleModal(paymentGatewayModal, 'close');
            } else {
                paymentGatewayModal.classList.add('hidden');
                setTimeout(() => {
                    paymentGatewayModal.style.display = 'none';
                }, 300);
            }
        });
        
        paymentGatewayModal.addEventListener('click', (e) => {
            if (e.target === paymentGatewayModal) {
                if (typeof modalManager !== 'undefined' && modalManager.handleModal) {
                    modalManager.handleModal(paymentGatewayModal, 'close');
                } else {
                    paymentGatewayModal.classList.add('hidden');
                    setTimeout(() => {
                        paymentGatewayModal.style.display = 'none';
                    }, 300);
                }
            }
        });
    }
}

// Global error handler for page initialization
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    console.error('Error at:', e.filename, 'line:', e.lineno);
});