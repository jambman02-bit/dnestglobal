// Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyAXsq9svDEd56Ce5noPtIMDueLnyW6Zkxw",
    authDomain: "dnest-realestate.firebaseapp.com",
    databaseURL: "https://dnest-realestate-default-rtdb.firebaseio.com",
    projectId: "dnest-realestate",
    storageBucket: "dnest-realestate.firebasestorage.app",
    messagingSenderId: "10019341610",
    appId: "1:10019341610:web:3bb8ea2af06351db7b4a53"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const auth = firebase.auth();
const storage = firebase.storage();

let currentAgentId = null;
let currentAgentEmail = null;
let currentAgentName = null;
let currentAgentPhoneNumber = null;

const LANDLORD_COMMISSION = 1000; // Naira per registered landlord
const AGENT_FEE_PERCENTAGE = 0.05; // 5% of property price as agent fee (example)

// Utility Functions
const formatCurrency = (amount, currency = 'N') => {
    return `${currency}${new Intl.NumberFormat('en-NG').format(amount)}`;
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const getFirebaseStorageUrl = async (path) => {
    try {
        const url = await storage.ref(path).getDownloadURL();
        return url;
    } catch (error) {
        console.error("Error fetching image URL:", path, error);
        return "https://via.placeholder.com/150"; // Default placeholder
    }
};

// Display Agent Info from Session Storage
const displayAgentInfo = () => {
    const storedUserId = sessionStorage.getItem('userId');
    const storedUsername = sessionStorage.getItem('username');
    const storedRole = sessionStorage.getItem('role');
    const storedPhoneNumber = sessionStorage.getItem('phoneNumber');

    // Update profile section
    document.getElementById('profileName').textContent = storedUsername || 'Not available';
    document.getElementById('profileEmail').textContent = currentAgentEmail || 'Email not available';
    document.getElementById('profilePhone').textContent = storedPhoneNumber || 'Phone number not available';

    // Update modal fields
    document.getElementById('modalAgentName').value = storedUsername || '';
    document.getElementById('modalAgentEmail').value = currentAgentEmail || '';
    document.getElementById('modalAgentPhone').value = storedPhoneNumber || '';

    // Update agent variables
    currentAgentName = storedUsername;
    currentAgentPhoneNumber = storedPhoneNumber;
};

// Profile Image Upload & Load
const profileImageInput = document.getElementById('profileImageInput');
const uploadProfileImageButton = document.getElementById('uploadProfileImageButton');
const agentProfileImageElem = document.getElementById('agentProfileImage');

uploadProfileImageButton.addEventListener('click', () => {
    profileImageInput.click();
});

profileImageInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file || !currentAgentId) {
        alert("Please log in to upload your profile image.");
        return;
    }

    const reader = new FileReader();

    reader.onloadend = async () => {
        const base64String = reader.result;

        try {
            // Save Base64 string to Firebase Realtime Database
            await db.ref(`/${currentAgentId}`).update({
                imageBase64: base64String
            });

            agentProfileImageElem.src = base64String;
            alert('Profile image uploaded and saved successfully!');
        } catch (error) {
            console.error("Error uploading profile image:", error);
            alert("Failed to upload image. Please try again.");
        }
    };

    reader.readAsDataURL(file);
});

// Load default profile image from DB on page load
const loadAgentProfileImage = async () => {
    if (!currentAgentId) return;

    try {
        const snapshot = await db.ref(`agents/${currentAgentId}/imageBase64`).once('value');
        const base64Image = snapshot.val();

        if (base64Image) {
            agentProfileImageElem.src = base64Image;
        } else {
            agentProfileImageElem.src = "https://via.placeholder.com/150";
        }
    } catch (error) {
        console.error("Error loading profile image:", error);
        agentProfileImageElem.src = "https://via.placeholder.com/150";
    }
};

// Record Agent Transaction
const recordAgentTransaction = async (agentId, relatedEntityId, type, amount, status, description) => {
    try {
        await db.ref('agent_transactions').push({
            agentId,
            relatedEntityId,
            type,
            amount,
            status,
            description,
            date: new Date().toISOString()
        });
        console.log("Agent transaction recorded successfully!");
    } catch (error) {
        console.error("Error recording agent transaction:", error);
    }
};

// Update Dashboard Stats
const updateDashboardStats = async () => {
    if (!currentAgentId) return;

    try {
        const agentRef = db.ref(`agents/${currentAgentId}`);
        const snapshot = await agentRef.once('value');
        const agentData = snapshot.val();

        if (agentData) {
            document.getElementById('totalEarnings').textContent = formatCurrency(agentData.totalEarnings || 0);
            const landlordCount = agentData.registeredLandlords ? Object.keys(agentData.registeredLandlords).length : 0;
            document.getElementById('registeredLandlordsCount').textContent = landlordCount;
            document.getElementById('payoutCurrentBalance').textContent = formatCurrency(agentData.totalEarnings || 0);
        }
    } catch (error) {
        console.error("Error updating dashboard stats:", error);
    }
};

// Fetch and Display Recent Agent Activities
const fetchAndDisplayAgentActivities = () => {
    const recentActivitiesDiv = document.getElementById('recentActivities');
    const loadingActivities = document.getElementById('loadingActivities');
    const noActivities = document.getElementById('noActivities');

    // Show loading indicator and hide "no activities" message initially
    if (recentActivitiesDiv) recentActivitiesDiv.innerHTML = ''; // Clear existing content
    if (loadingActivities) loadingActivities.classList.remove('hidden');
    if (noActivities) noActivities.classList.add('hidden');

    // Ensure we have a current agent ID to fetch data for
    if (!currentAgentId) {
        if (loadingActivities) loadingActivities.classList.add('hidden');
        if (noActivities) {
            noActivities.classList.remove('hidden');    
            noActivities.textContent = "Please log in to view activities.";
        }
        console.warn("Agent ID not available. Cannot fetch activities.");
        return;
    }

    // Listen for real-time changes to agent_transactions for the current agent
    db.ref('agent_transactions')
      .orderByChild('agentId')
      .equalTo(currentAgentId)
      .on('value', (snapshot) => {
          const activitiesData = snapshot.val();
          
          // Clear previous content before rendering new data and hide loading
          if (recentActivitiesDiv) recentActivitiesDiv.innerHTML = ''; 
          if (loadingActivities) loadingActivities.classList.add('hidden'); 

          if (activitiesData) {
              // Convert the object of activities into an array for sorting
              const activityArray = Object.keys(activitiesData).map(key => ({
                  id: key,
                  ...activitiesData[key]
              }));

              // Sort activities by date in descending order (newest first)
              activityArray.sort((a, b) => new Date(b.date) - new Date(a.date));

              // Check if there are any activities after sorting and filtering
              if (activityArray.length === 0) {
                  if (noActivities) {
                      noActivities.classList.remove('hidden');
                      noActivities.textContent = "No recent activities found for your account.";
                  }
                  return;
              }

              // Display only a limited number of recent activities for brevity in the dashboard
              const displayLimit = 5; 
              activityArray.slice(0, displayLimit).forEach(activity => {
                  let iconClass = 'fas fa-info-circle text-gray-500';
                  let amountText = '';
                  let amountClass = 'text-gray-800';

                  // Determine icon, amount text, and color based on transaction type
                  if (activity.type === 'landlord_commission') {
                      iconClass = 'fas fa-handshake text-green-600';
                      amountClass = 'text-green-600';
                      amountText = `+ ${formatCurrency(activity.amount)}`;
                  } else if (activity.type === 'agent_fee') {
                      iconClass = 'fas fa-money-bill-wave text-blue-600';
                      amountClass = 'text-blue-600';
                      amountText = `+ ${formatCurrency(activity.amount)}`;
                  } else if (activity.type === 'payout_request') {
                      iconClass = 'fas fa-share-square text-orange-600';
                      amountClass = 'text-orange-600';
                      amountText = `- ${formatCurrency(activity.amount)}`;
                  }

                  // Create the HTML element for the activity item
                  const activityItem = document.createElement('div');
                  activityItem.className = 'p-3 bg-white rounded-lg border border-gray-200 flex items-center justify-between shadow-sm';
                  activityItem.innerHTML = `
                      <div class="flex items-center space-x-3">
                          <i class="${iconClass} text-xl"></i>
                          <div>
                              <p class="font-semibold text-gray-800">${activity.description || activity.type.replace(/_/g, ' ').toUpperCase()}</p>
                              <p class="text-xs text-gray-600">${new Date(activity.date).toLocaleString()}</p>
                          </div>
                      </div>
                      <p class="font-bold ${amountClass}">${amountText}</p>
                  `;
                  if (recentActivitiesDiv) recentActivitiesDiv.appendChild(activityItem);
              });
          } else {
              // If no activitiesData (snapshot.val() is null), display "no activities"
              if (noActivities) {
                  noActivities.classList.remove('hidden');
                  noActivities.textContent = "No recent activities found.";
              }
          }
      }, (error) => {
          // Error handling for database read
          console.error("Error fetching agent activities:", error);
          if (loadingActivities) loadingActivities.classList.add('hidden');
          if (noActivities) {
              noActivities.classList.remove('hidden');    
              noActivities.textContent = `Error loading activities: ${error.message}`;
          }
      });
};

// NEW FUNCTION: Fetch and Display Registered Landlords
const fetchAndDisplayRegisteredLandlords = async () => {
    if (!currentAgentId) {
        console.warn("Agent ID not available for fetching registered landlords.");
        return;
    }

    try {
        const landlordsTableBody = document.getElementById('landlordsTableBody');
        const loadingLandlords = document.getElementById('loadingLandlords');
        const noLandlords = document.getElementById('noLandlords');

        // Show loading state
        if (landlordsTableBody) landlordsTableBody.innerHTML = '';
        if (loadingLandlords) loadingLandlords.classList.remove('hidden');
        if (noLandlords) noLandlords.classList.add('hidden');

        // Get agent's registered landlords
        const agentSnapshot = await db.ref(`agents/${currentAgentId}/registeredLandlords`).once('value');
        const registeredLandlords = agentSnapshot.val();

        if (!registeredLandlords) {
            if (loadingLandlords) loadingLandlords.classList.add('hidden');
            if (noLandlords) {
                noLandlords.classList.remove('hidden');
                noLandlords.textContent = "No landlords registered yet.";
            }
            return;
        }

        // Get details for each landlord
        const landlordIds = Object.keys(registeredLandlords);
        const landlordsPromises = landlordIds.map(async (landlordId) => {
            const landlordSnapshot = await db.ref(`users/${landlordId}`).once('value');
            return {
                id: landlordId,
                ...landlordSnapshot.val()
            };
        });

        const landlordsData = await Promise.all(landlordsPromises);

        // Hide loading and display data
        if (loadingLandlords) loadingLandlords.classList.add('hidden');

        if (landlordsData.length === 0) {
            if (noLandlords) {
                noLandlords.classList.remove('hidden');
                noLandlords.textContent = "No landlords registered yet.";
            }
            return;
        }

        // Sort landlords by registration date (newest first)
        landlordsData.sort((a, b) => new Date(b.registrationDate || 0) - new Date(a.registrationDate || 0));

        // Populate the table
        landlordsData.forEach((landlord, index) => {
            const row = landlordsTableBody.insertRow();
            row.className = 'hover:bg-gray-50 transition-colors duration-200';
            
            // Number
            const numberCell = row.insertCell(0);
            numberCell.className = 'px-4 py-3 text-sm text-gray-700';
            numberCell.textContent = index + 1;
            
            // Name
            const nameCell = row.insertCell(1);
            nameCell.className = 'px-4 py-3 text-sm font-medium text-gray-900';
            nameCell.textContent = landlord.name || 'N/A';
            
            // Email
            const emailCell = row.insertCell(2);
            emailCell.className = 'px-4 py-3 text-sm text-gray-700';
            emailCell.textContent = landlord.email || 'N/A';
            
            // Phone
            const phoneCell = row.insertCell(3);
            phoneCell.className = 'px-4 py-3 text-sm text-gray-700';
            phoneCell.textContent = landlord.phoneNumber || 'N/A';
            
            // Registration Date
            const dateCell = row.insertCell(4);
            dateCell.className = 'px-4 py-3 text-sm text-gray-700';
            dateCell.textContent = landlord.registrationDate ? formatDate(landlord.registrationDate) : 'N/A';
            
            // Status
            const statusCell = row.insertCell(5);
            statusCell.className = 'px-4 py-3 text-sm';
            const statusSpan = document.createElement('span');
            statusSpan.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800';
            statusSpan.innerHTML = '<i class="fas fa-check-circle mr-1"></i> Active';
            statusCell.appendChild(statusSpan);
        });

    } catch (error) {
        console.error("Error fetching registered landlords:", error);
        const noLandlords = document.getElementById('noLandlords');
        if (noLandlords) {
            noLandlords.classList.remove('hidden');
            noLandlords.textContent = `Error loading landlords: ${error.message}`;
        }
    }
};

// Fetch and Display Payout Transactions
const fetchAndDisplayPayoutTransactions = async () => {
    if (!currentAgentId) {
        console.warn("Agent ID not available for fetching payout transactions.");
        return;
    }

    try {
        const payoutHistoryTableBody = document.getElementById('payoutHistoryTableBody');
        if (!payoutHistoryTableBody) {
            console.error("Element with ID 'payoutHistoryTableBody' not found. Cannot display payout history.");
            return;
        }
        payoutHistoryTableBody.innerHTML = ''; // Clear previous transactions

        const snapshot = await db.ref('agent_transactions')
                                     .orderByChild('agentId')
                                     .equalTo(currentAgentId)
                                     .once('value');

        const transactions = snapshot.val();
        let hasPayouts = false;

        if (transactions) {
            const transactionList = Object.keys(transactions).map(key => ({
                id: key,
                ...transactions[key]
            }));

            // Filter for payout requests and sort by date, newest first
            const payoutRequests = transactionList
                                         .filter(t => t.type === 'payout_request')
                                         .sort((a, b) => new Date(b.date) - new Date(a.date));

            if (payoutRequests.length > 0) {
                hasPayouts = true;
                payoutRequests.forEach(transaction => {
                    const row = payoutHistoryTableBody.insertRow();
                    row.insertCell(0).textContent = new Date(transaction.date).toLocaleString();
                    row.insertCell(1).textContent = formatCurrency(transaction.amount);
                    row.insertCell(2).textContent = transaction.description || 'Payout Request';
                    const statusCell = row.insertCell(3);
                    statusCell.textContent = transaction.status ? transaction.status.toUpperCase() : 'N/A';
                    statusCell.className = transaction.status === 'completed' ? 'text-green-600' : (transaction.status === 'pending' ? 'text-yellow-600' : 'text-gray-600');
                });
            }
        }

        if (!hasPayouts) {
            const row = payoutHistoryTableBody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 4;
            cell.textContent = "No payout history found.";
            cell.className = "text-center text-gray-500 py-4";
        }

    } catch (error) {
        console.error("Error fetching payout transactions:", error);
        const payoutHistoryTableBody = document.getElementById('payoutHistoryTableBody');
        if (payoutHistoryTableBody) {
            payoutHistoryTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-red-500 py-4">Error loading payout history.</td></tr>`;
        }
    }
};

// Register Landlord Logic
const registerLandlordForm = document.getElementById('registerLandlordForm');

registerLandlordForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!currentAgentId) {
        alert("Please log in as an agent to register landlords.");
        return;
    }

    const landlordName = document.getElementById('landlordName').value.trim();
    const landlordEmail = document.getElementById('landlordEmail').value.trim().toLowerCase();
    const landlordPhone = document.getElementById('landlordPhone').value.trim();
    const landlordPassword = document.getElementById('landlordPassword').value;

    if (!landlordName || !landlordEmail || !landlordPhone || !landlordPassword) {
        alert('All landlord fields are required.');
        return;
    }

    if (landlordPassword.length < 6) {
        alert('Password must be at least 6 characters long.');
        return;
    }

    try {
        // 1. Create the landlord in Firebase Authentication
        const userCredential = await auth.createUserWithEmailAndPassword(landlordEmail, landlordPassword);
        const landlordAuthId = userCredential.user.uid;

        // 2. Create landlord entry in Realtime Database
        const newLandlordRef = db.ref(`users/${landlordAuthId}`);

        // Create landlord user in Realtime Database - FIXED: Use currentAgentId for registeredByAgentId
        await newLandlordRef.set({
            name: landlordName,
            email: landlordEmail,
            phoneNumber: landlordPhone,
            role: "landlord",
            registeredByAgentId: currentAgentId, // This now correctly uses the logged-in agent's ID
            registrationDate: new Date().toISOString(),
        });

        // 3. Update agent's data: Add commission and link landlord
        const agentRef = db.ref(`agents/${currentAgentId}`);
        const agentSnapshot = await agentRef.once('value');
        const agentData = agentSnapshot.val();

        let currentEarnings = 0;
        let registeredLandlords = {};

        if (agentData) {
            currentEarnings = agentData.totalEarnings || 0;
            registeredLandlords = agentData.registeredLandlords || {};
        } else {
            console.warn(`Agent data not found for ID: ${currentAgentId}. Initializing earnings and landlords.`);
        }

        const updatedEarnings = currentEarnings + LANDLORD_COMMISSION;
        registeredLandlords[landlordAuthId] = true;

        await agentRef.update({
            totalEarnings: updatedEarnings,
            registeredLandlords: registeredLandlords
        });

        // 4. Record the transaction for commission
        await recordAgentTransaction(
            currentAgentId,
            landlordAuthId,
            'landlord_commission',
            LANDLORD_COMMISSION,
            'completed',
            `Landlord: ${landlordName}`
        );

        alert(`Landlord "${landlordName}" registered successfully! You earned ${formatCurrency(LANDLORD_COMMISSION)} commission.`);
        registerLandlordForm.reset();

        // Update dashboard stats and activities
        updateDashboardStats();
        fetchAndDisplayAgentActivities();
        
        // Refresh the landlords list if we're on that tab
        const activeTab = document.querySelector('.tab-button.active');
        if (activeTab && activeTab.dataset.tab === 'registered-landlords') {
            fetchAndDisplayRegisteredLandlords();
        }
    } catch (error) {
        console.error("Error registering landlord:", error);

        // Handle specific Firebase Auth errors
        let errorMessage = `Failed to register landlord: ${error.message}`;
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = "This email is already registered. Please use a different email.";
        } else if (error.code === 'auth/invalid-email') {
            errorMessage = "Please enter a valid email address.";
        } else if (error.code === 'auth/weak-password') {
            errorMessage = "Password should be at least 6 characters.";
        }

        alert(errorMessage);
    }
});

// Tab Navigation Function (Moved outside initializeDashboard for global access)
function setActiveTab(buttonToActivate) {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(btn => {
        btn.classList.remove('active', 'text-blue-600');
        btn.classList.add('text-gray-500');
    });
    tabContents.forEach(content => {
        content.classList.add('hidden');
    });

    buttonToActivate.classList.add('active', 'text-blue-600');
    buttonToActivate.classList.remove('text-gray-500');

    const activeTabId = buttonToActivate.dataset.tab + '-content';
    const currentContent = document.getElementById(activeTabId);
    if (currentContent) {
        currentContent.classList.remove('hidden');
    }

    // Call fetch functions based on active tab
    if (buttonToActivate.dataset.tab === 'dashboard') {
        updateDashboardStats();
        fetchAndDisplayAgentActivities();
    } else if (buttonToActivate.dataset.tab === 'registered-landlords') {
        fetchAndDisplayRegisteredLandlords();
    } else if (buttonToActivate.dataset.tab === 'payout-history') {
        fetchAndDisplayPayoutTransactions();
    } else if (buttonToActivate.dataset.tab === 'profile') {
        displayAgentInfo();
    }
}

// Initialize the dashboard
const initializeDashboard = () => {
    // Edit Profile Modal Logic
    const editProfileButton = document.getElementById('editProfileButton');
    const editProfileModal = document.getElementById('editProfileModal');
    const closeEditProfileModalButton = document.getElementById('closeEditProfileModalButton');
    const saveProfileChangesButton = document.getElementById('saveProfileChangesButton');

    editProfileButton.addEventListener('click', () => {
        editProfileModal.classList.remove('hidden');
    });

    closeEditProfileModalButton.addEventListener('click', () => {
        editProfileModal.classList.add('hidden');
    });

    saveProfileChangesButton.addEventListener('click', async (event) => {
        event.preventDefault();
        const newAgentName = document.getElementById('modalAgentName').value.trim();
        const newAgentPhone = document.getElementById('modalAgentPhone').value.trim();

        if (!newAgentName || !newAgentPhone) {
            alert('Agent Name and Phone Number are required.');
            return;
        }

        if (!currentAgentId) {
            alert("Agent not logged in. Cannot update profile.");
            return;
        }

        try {
            // Update in Firebase
            await db.ref(`agents/${currentAgentId}`).update({
                name: newAgentName,
                phoneNumber: newAgentPhone
            });
            
            // Update session storage
            sessionStorage.setItem('username', newAgentName);
            sessionStorage.setItem('phoneNumber', newAgentPhone);
            
            // Update UI
            displayAgentInfo();
            
            alert('Profile updated successfully!');
            editProfileModal.classList.add('hidden');
        } catch (error) {
            console.error("Error updating agent profile:", error);
            alert(`Failed to update profile: ${error.message}. Please try again.`);
        }
    });

    // Payout History Logic
    const requestPayoutButton = document.getElementById('requestPayoutButton');
    const payoutModal = document.getElementById('payoutModal');
    const closePayoutModalButton = document.getElementById('closePayoutModalButton');
    const submitPayoutRequestButton = document.getElementById('submitPayoutRequest');

    requestPayoutButton.addEventListener('click', async () => {
        await updateDashboardStats();
        payoutModal.classList.remove('hidden');
    });

    closePayoutModalButton.addEventListener('click', () => {
        payoutModal.classList.add('hidden');
    });

    submitPayoutRequestButton.addEventListener('click', async () => {
        const amount = parseFloat(document.getElementById('payoutAmount').value);
        const bankName = document.getElementById('bankName').value.trim();
        const accountNumber = document.getElementById('accountNumber').value.trim();
        const currentBalance = parseFloat(document.getElementById('payoutCurrentBalance').textContent.replace('N', '').replace(/,/g, ''));

        if (isNaN(amount) || amount <= 0) {
            alert('Please enter a valid amount for payout.');
            return;
        }
        if (amount > currentBalance) {
            alert(`You cannot request more than your current balance (${formatCurrency(currentBalance)}).`);
            return;
        }
        if (!bankName || !accountNumber) {
            alert('Bank Name and Account Number are required.');
            return;
        }

        if (!currentAgentId) {
            alert("Agent not logged in. Cannot request payout.");
            return;
        }

        try {
            // Deduct amount from agent's balance
            const agentRef = db.ref(`agents/${currentAgentId}`);
            await agentRef.update({ totalEarnings: currentBalance - amount });

            // Record the payout request transaction
            await recordAgentTransaction(
                currentAgentId,
                null,
                'payout_request',
                amount,
                'pending',
                `To ${bankName} - Acc: ${accountNumber}`
            );

            alert('Payout request submitted successfully! Your balance has been adjusted. Funds will be transferred to your account shortly.');
            payoutModal.classList.add('hidden');
            document.getElementById('payoutAmount').value = '';
            document.getElementById('bankName').value = '';
            document.getElementById('accountNumber').value = '';
            
            // Update dashboard and activities
            updateDashboardStats();
            fetchAndDisplayAgentActivities();
            fetchAndDisplayPayoutTransactions();
        } catch (error) {
            console.error("Error submitting payout request:", error);
            alert(`Failed to submit payout request: ${error.message}. Please try again.`);
        }
    });

    // Tab Bar Logic
    const tabButtons = document.querySelectorAll('.tab-button');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => setActiveTab(button));
    });

    // Logout Functionality
    const logoutButton = document.getElementById('logoutButton');
    logoutButton.addEventListener('click', async () => {
        try {
            await auth.signOut();
            sessionStorage.clear();
            window.location.href = 'login.html';
        } catch (error) {
            console.error("Error during logout:", error);
            alert("Logout failed. Please try again.");
        }
    });
};

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            currentAgentId = user.uid;
            currentAgentEmail = user.email;

            // Role check using sessionStorage
            const sessionRole = sessionStorage.getItem('role');
            if (sessionRole !== 'agent') {
                alert("Access Denied: You are not authorized as an agent.");
                await auth.signOut();
                window.location.href = 'login.html';
                return;
            }

            console.log("Agent signed in:", currentAgentId);
            loadAgentProfileImage();
            initializeDashboard();

            // Activate the initial tab and fetch data
            const initialActiveButton = document.querySelector('.tab-button.active');
            if (initialActiveButton) {
                setActiveTab(initialActiveButton);
            } else {
                const firstTabButton = document.querySelector('.tab-button');
                if (firstTabButton) {
                    setActiveTab(firstTabButton);
                }
            }
        } else {
            // Development fallback for unauthenticated access (for testing purposes)
            currentAgentId = "agent001";
            currentAgentEmail = "agent@example.com";
            console.log("No user signed in. Using static ID for demo.");
            
            // Initialize dashboard functions even without a live user
            loadAgentProfileImage();
            initializeDashboard();

            const initialActiveButton = document.querySelector('.tab-button.active');
            if (initialActiveButton) {
                setActiveTab(initialActiveButton);
            } else {
                const firstTabButton = document.querySelector('.tab-button');
                if (firstTabButton) {
                    setActiveTab(firstTabButton);
                }
            }
        }
    });
});