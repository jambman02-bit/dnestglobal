// Firebase Configuration (REPLACE WITH YOUR ACTUAL CONFIG)
const firebaseConfig = {
    apiKey: "AIzaSyAXsq9svDEd56Ce5noPtIMDueLnyW6Zkxw", // REPLACE WITH YOUR ACTUAL API KEY
    authDomain: "dnest-realestate.firebaseapp.com",
    databaseURL: "https://dnest-realestate-default-rtdb.firebaseio.com",
    projectId: "dnest-realestate",
    storageBucket: "dnest-realestate.firebasestorage.app",
    messagingSenderId: "10019341610",
    appId: "1:10019341610:web:3bb8ea2af06351db7b4a53"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const database = firebase.database();

// --- DOM Elements ---
const tabButtons = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');

// --- Your Properties Tab ---
const addPropertyButton = document.getElementById('addPropertyButton');
const landlordPropertiesList = document.getElementById('landlordPropertiesList');
const loadingLandlordProperties = document.getElementById('loadingLandlordProperties');
const noLandlordProperties = document.getElementById('noLandlordProperties');

// Add/Edit Property Modals
const addPropertyModal = document.getElementById('addPropertyModal');
const closeAddPropertyModalButton = document.getElementById('closeAddPropertyModalButton');
const addPropertyForm = document.getElementById('addPropertyForm');
const propertyImageInput = document.getElementById('propertyImageInput');
const selectImagesButton = document.getElementById('selectImagesButton');
const imagePreviewsContainer = document.getElementById('imagePreviewsContainer');
const imageError = document.getElementById('imageError');

const editPropertyModal = document.getElementById('editPropertyModal');
const closeEditPropertyModalButton = document.getElementById('closeEditPropertyModalButton');
const editPropertyForm = document.getElementById('editPropertyForm');
const editPropertyIdInput = document.getElementById('editPropertyId');
const editPropertyImageInput = document.getElementById('editPropertyImageInput');
const editSelectImagesButton = document.getElementById('editSelectImagesButton');
const editImagePreviewsContainer = document.getElementById('editImagePreviewsContainer');
const editImageError = document.getElementById('editImageError');

let selectedFiles = []; // For new property images
let editSelectedFiles = []; // For editing property images

// --- Paid Users Tab ---
const paymentsTableBody = document.getElementById('paymentsTableBody');
const loadingPaymentsRow = document.getElementById('loadingPaymentsRow');
const noPaymentsRow = document.getElementById('noPaymentsRow');

// --- Profile Tab ---
const landlordProfileImage = document.getElementById('landlordProfileImage');
const landlordProfileImageInput = document.getElementById('landlordProfileImageInput');
const uploadLandlordProfileImageButton = document.getElementById('uploadLandlordProfileImageButton');
const profileName = document.getElementById('profileName');
const profileEmail = document.getElementById('profileEmail');
const profilePhoneNumber = document.getElementById('profilePhoneNumber');
const profileRegisteredByAgent = document.getElementById('profileRegisteredByAgent');
const profileRegistrationDate = document.getElementById('profileRegistrationDate');
const editProfileButton = document.getElementById('editProfileButton');
const logoutButton = document.getElementById('logoutButton');

const editProfileModal = document.getElementById('editProfileModal');
const closeEditProfileModalButton = document.getElementById('closeEditProfileModalButton');
const editProfileForm = document.getElementById('editProfileForm');
const modalName = document.getElementById('modalName');
const modalEmail = document.getElementById('modalEmail');
const modalPhoneNumber = document.getElementById('modalPhoneNumber');
const saveProfileChangesButton = document.getElementById('saveProfileChangesButton');

// --- Header Profile Pic ---
const headerProfilePic = document.getElementById('headerProfilePic');
const headerLandlordName = document.getElementById('headerLandlordName');


let currentLandlordId = null;
let currentAgentId = null; // Declare a variable to store the agentId

// --- Utility Functions ---

function showToast(message, type = 'success') {
    // A simple toast notification (you might want a more robust library)
    const toast = document.createElement('div');
    toast.className = `fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-[1001] ${type === 'success' ? 'bg-green-500' : 'bg-red-500'}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function showModal(modalElement) {
    modalElement.classList.remove('hidden');
}

function hideModal(modalElement) {
    modalElement.classList.add('hidden');
}

function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

function displayImagePreviews(files, containerElement, isEdit = false) {
    containerElement.innerHTML = ''; // Clear previous previews
    if (files.length === 0) return;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const imgContainer = document.createElement('div');
            imgContainer.className = 'relative group';

            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'image-preview';
            imgContainer.appendChild(img);

            const removeButton = document.createElement('button');
            removeButton.innerHTML = '&times;';
            removeButton.className = 'absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200';
            removeButton.onclick = () => {
                if (isEdit) {
                    editSelectedFiles = editSelectedFiles.filter(f => f !== file);
                    displayImagePreviews(editSelectedFiles, editImagePreviewsContainer, true);
                    checkImageCount(editSelectedFiles.length, true);
                } else {
                    selectedFiles = selectedFiles.filter(f => f !== file);
                    displayImagePreviews(selectedFiles, imagePreviewsContainer);
                    checkImageCount(selectedFiles.length);
                }
            };
            imgContainer.appendChild(removeButton);

            containerElement.appendChild(imgContainer);
        };
        reader.readAsDataURL(file);
    });
}

function checkImageCount(count, isEdit = false) {
    const errorElement = isEdit ? editImageError : imageError;
    if (count === 0 || count > 3) {
        errorElement.classList.remove('hidden');
        return false;
    } else {
        errorElement.classList.add('hidden');
        return true;
    }
}


// --- Authentication and Data Loading ---

auth.onAuthStateChanged(async (user) => {
    if (user) {
        currentLandlordId = user.uid;
        console.log("Landlord logged in:", currentLandlordId);
        // Check if the user has 'landlord' role (important for security)
        const userRef = database.ref('users/' + currentLandlordId);
        userRef.once('value', async (snapshot) => {
            const userData = snapshot.val();
            if (userData && userData.role === 'landlord') {
                console.log("User is a landlord.");
                displayLandlordProfile(userData);
                fetchLandlordProperties();
                fetchPaymentsReceived();
                // Store the agentId when the landlord logs in
                currentAgentId = userData.registeredByAgentId || null; 
                // Activate the "Your Properties" tab by default
                document.querySelector('.tab-button[data-tab="your-properties"]').click();
            } else {
                alert("Access denied. You are not a landlord.");
                auth.signOut(); // Log out non-landlords
                window.location.href = 'login.html'; // Redirect to login
            }
        });

    } else {
        console.log("No landlord logged in. Redirecting to login.");
        window.location.href = 'login.html'; // Redirect to your login page
    }
});

async function displayLandlordProfile(userData) {
    profileName.textContent = userData.name || 'N/A';
    profileEmail.textContent = userData.email || 'N/A';
    profilePhoneNumber.textContent = userData.phoneNumber || 'N/A';
    profileRegistrationDate.textContent = userData.registrationDate ? new Date(userData.registrationDate).toLocaleDateString() : 'N/A';

    // Fetch agent name
    if (userData.registeredByAgentId) {
        const agentRef = database.ref('users/' + userData.registeredByAgentId);
        agentRef.once('value', (snapshot) => {
            const agentData = snapshot.val();
            profileRegisteredByAgent.textContent = agentData ? agentData.name : 'Unknown Agent';
        }).catch(error => {
            console.error("Error fetching agent details:", error);
            profileRegisteredByAgent.textContent = 'Error fetching agent';
        });
    } else {
        profileRegisteredByAgent.textContent = 'Not registered by an agent';
    }

    if (userData.profilePic) {
        landlordProfileImage.src = userData.profilePic;
        headerProfilePic.src = userData.profilePic;
    } else {
        landlordProfileImage.src = "https://via.placeholder.com/150"; // Default
        headerProfilePic.src = "https://via.placeholder.com/30"; // Default
    }
    headerLandlordName.textContent = userData.name || 'Landlord';
}

// --- Property Management ---

function fetchLandlordProperties() {
    loadingLandlordProperties.classList.remove('hidden');
    landlordPropertiesList.innerHTML = ''; // Clear previous listings

    const propertiesRef = database.ref('properties');
    propertiesRef.orderByChild('landlordId').equalTo(currentLandlordId).on('value', (snapshot) => {
        loadingLandlordProperties.classList.add('hidden');
        if (snapshot.exists()) {
            noLandlordProperties.classList.add('hidden');
            snapshot.forEach((childSnapshot) => {
                const property = childSnapshot.val();
                property.id = childSnapshot.key;
                displayPropertyCard(property);
            });
        } else {
            noLandlordProperties.classList.remove('hidden');
        }
    }, (error) => {
        console.error("Error fetching landlord properties:", error);
        loadingLandlordProperties.classList.add('hidden');
        noLandlordProperties.classList.remove('hidden');
        noLandlordProperties.textContent = "Error loading properties.";
    });
}

function displayPropertyCard(property) {
    const card = document.createElement('div');
    card.className = 'dashboard-card overflow-hidden flex flex-col relative'; // Added relative for edit/delete buttons
    card.innerHTML = `
        <div class="relative h-48 w-full bg-gray-200 overflow-hidden">
            <img src="${property.images && property.images.image1 ? property.images.image1 : 'https://via.placeholder.com/400x300?text=No+Image'}" 
                 alt="${property.title}" class="w-full h-full object-cover">
            <span class="absolute top-2 left-2 bg-blue-500 text-white text-xs font-semibold px-2 py-1 rounded-full">${property.type === 'rent' ? 'For Rent' : 'For Sale'}</span>
        </div>
        <div class="p-4 flex-1 flex flex-col">
            <h3 class="text-xl font-semibold text-gray-800 mb-2">${property.title}</h3>
            <p class="text-gray-600 text-sm mb-2 line-clamp-3">${property.description}</p>
            <p class="text-lg font-bold text-green-600 mb-2">N${new Intl.NumberFormat().format(property.price)}</p>
            <p class="text-gray-500 text-sm flex items-center mb-4">
                <i class="fas fa-map-marker-alt mr-2"></i> ${property.location}
            </p>
            <div class="flex-grow"></div> <div class="flex space-x-2 mt-4">
                <button class="edit-property-btn bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-2 px-4 rounded-lg text-sm transition duration-300 ease-in-out flex-1" data-property-id="${property.id}">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="delete-property-btn bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg text-sm transition duration-300 ease-in-out flex-1" data-property-id="${property.id}">
                    <i class="fas fa-trash-alt"></i> Delete
                </button>
            </div>
        </div>
    `;
    landlordPropertiesList.appendChild(card);

    // Add event listeners for edit/delete buttons
    card.querySelector('.edit-property-btn').addEventListener('click', (e) => openEditPropertyModal(e.currentTarget.dataset.propertyId));
    card.querySelector('.delete-property-btn').addEventListener('click', (e) => deleteProperty(e.currentTarget.dataset.propertyId));
}

// --- Add Property Logic ---
selectImagesButton.addEventListener('click', () => {
    propertyImageInput.click();
});

propertyImageInput.addEventListener('change', (event) => {
    selectedFiles = Array.from(event.target.files).slice(0, 3); // Limit to 3 files
    displayImagePreviews(selectedFiles, imagePreviewsContainer);
    checkImageCount(selectedFiles.length);
});

addPropertyForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!checkImageCount(selectedFiles.length)) {
        showToast("Please upload 1 to 3 images.", "error");
        return;
    }

    const title = document.getElementById('propertyTitle').value;
    const description = document.getElementById('propertyDescription').value;
    const price = parseFloat(document.getElementById('propertyPrice').value);
    const type = document.getElementById('propertyType').value;
    const location = document.getElementById('propertyLocation').value;

    const propertyImages = {};
    for (let i = 0; i < selectedFiles.length; i++) {
        propertyImages[`image${i + 1}`] = await convertFileToBase64(selectedFiles[i]);
    }

    const newProperty = {
        landlordId: currentLandlordId,
        agentId: currentAgentId, // <-- This is the added line for agentId
        title,
        description,
        price,
        type,
        location,
        images: propertyImages,
        status: 'available', // Default status
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    try {
        await database.ref('properties').push(newProperty);
        showToast("Property added successfully!");
        addPropertyForm.reset();
        selectedFiles = []; // Clear files
        imagePreviewsContainer.innerHTML = ''; // Clear previews
        hideModal(addPropertyModal);
        // No need to re-fetch all, Firebase's 'on' listener will update
    } catch (error) {
        console.error("Error adding property:", error);
        showToast("Error adding property: " + error.message, "error");
    }
});

// --- Edit Property Logic ---
async function openEditPropertyModal(propertyId) {
    const propertyRef = database.ref('properties/' + propertyId);
    const snapshot = await propertyRef.once('value');
    const property = snapshot.val();

    if (property) {
        editPropertyIdInput.value = propertyId;
        document.getElementById('editPropertyTitle').value = property.title;
        document.getElementById('editPropertyDescription').value = property.description;
        document.getElementById('editPropertyPrice').value = property.price;
        document.getElementById('editPropertyType').value = property.type;
        document.getElementById('editPropertyLocation').value = property.location;

        // Populate image previews
        editSelectedFiles = []; // Clear previous edit files
        editImagePreviewsContainer.innerHTML = '';
        if (property.images) {
            Object.values(property.images).forEach(base64Image => {
                if (base64Image) {
                    const imgContainer = document.createElement('div');
                    imgContainer.className = 'relative group';

                    const img = document.createElement('img');
                    img.src = base64Image;
                    img.className = 'image-preview';
                    imgContainer.appendChild(img);

                    const removeButton = document.createElement('button');
                    removeButton.innerHTML = '&times;';
                    removeButton.className = 'absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200';
                    removeButton.onclick = () => {
                        // Mark for deletion or rebuild the object without this image
                        // For simplicity, we'll mark this for a new image upload or remove it from the array
                        // A more robust solution might store original image keys to delete from DB
                        const newFiles = Object.values(property.images).filter(img => img !== base64Image);
                        property.images = {}; // Clear current images
                        newFiles.forEach((img, idx) => property.images[`image${idx + 1}`] = img);
                        displayImagePreviews(Object.values(property.images).map(b64 => new File([b64], "temp", { type: "image/png" })), editImagePreviewsContainer, true); // Re-display
                        editSelectedFiles = Object.values(property.images).map(b64 => new File([b64], "temp", { type: "image/png" })); // Update selected files
                        checkImageCount(editSelectedFiles.length, true);
                    };
                    imgContainer.appendChild(removeButton);
                    editImagePreviewsContainer.appendChild(imgContainer);

                    // Add existing base64 images to editSelectedFiles as dummy Files for count/logic
                    editSelectedFiles.push(new File([base64Image], "existing_image", {type: "image/png"}));
                }
            });
            checkImageCount(editSelectedFiles.length, true);
        } else {
            checkImageCount(0, true);
        }
        showModal(editPropertyModal);
    }
}

editSelectImagesButton.addEventListener('click', () => {
    editPropertyImageInput.click();
});

editPropertyImageInput.addEventListener('change', async (event) => {
    const newFiles = Array.from(event.target.files).slice(0, 3); // Limit new uploads to 3
    
    // Convert new files to base64 immediately for display and storage
    const newBase64Files = await Promise.all(newFiles.map(file => convertFileToBase64(file)));
    
    // Combine existing images (if any) with new ones.
    // For simplicity, new uploads will replace old ones if the count exceeds 3.
    // A more complex system might merge or allow users to pick which to keep.
    editSelectedFiles = newBase64Files; // Overwrite for simplicity
    
    displayImagePreviews(editSelectedFiles, editImagePreviewsContainer, true);
    checkImageCount(editSelectedFiles.length, true);
});


editPropertyForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!checkImageCount(editSelectedFiles.length, true)) {
        showToast("Please upload 1 to 3 images.", "error");
        return;
    }

    const propertyId = editPropertyIdInput.value;
    const title = document.getElementById('editPropertyTitle').value;
    const description = document.getElementById('editPropertyDescription').value;
    const price = parseFloat(document.getElementById('editPropertyPrice').value);
    const type = document.getElementById('editPropertyType').value;
    const location = document.getElementById('editPropertyLocation').value;

    const updatedImages = {};
    for (let i = 0; i < editSelectedFiles.length; i++) {
        // If it's a File object (newly selected), convert it.
        // If it's a dummy File object from existing base64, its content is already base64.
        const fileContent = editSelectedFiles[i].size > 0 ? await convertFileToBase64(editSelectedFiles[i]) : editSelectedFiles[i].name;
        updatedImages[`image${i + 1}`] = fileContent;
    }

    const updates = {
        title,
        description,
        price,
        type,
        location,
        images: updatedImages,
        updatedAt: new Date().toISOString()
    };

    try {
        await database.ref('properties/' + propertyId).update(updates);
        showToast("Property updated successfully!");
        hideModal(editPropertyModal);
        // Firebase's 'on' listener will automatically re-render the list
    } catch (error) {
        console.error("Error updating property:", error);
        showToast("Error updating property: " + error.message, "error");
    }
});

// --- Delete Property Logic ---
async function deleteProperty(propertyId) {
    if (confirm("Are you sure you want to delete this property? This action cannot be undone.")) {
        try {
            await database.ref('properties/' + propertyId).remove();
            showToast("Property deleted successfully!");
            // The 'on' listener will automatically remove it from the UI
        } catch (error) {
            console.error("Error deleting property:", error);
            showToast("Error deleting property: " + error.message, "error");
        }
    }
}


// --- Payments Received ---
function fetchPaymentsReceived() {
    loadingPaymentsRow.classList.remove('hidden');
    noPaymentsRow.classList.add('hidden');
    paymentsTableBody.innerHTML = ''; // Clear previous entries

    const paymentsRef = database.ref('payments');
    // Fetch all payments, then filter client-side for properties owned by current landlord
    // For large datasets, a more efficient approach would be to structure payments by landlord or use Firebase Functions
    paymentsRef.on('value', async (snapshot) => {
        const allPayments = snapshot.val();
        if (!allPayments) {
            loadingPaymentsRow.classList.add('hidden');
            noPaymentsRow.classList.remove('hidden');
            return;
        }

        const landlordPropertiesSnapshot = await database.ref('properties').orderByChild('landlordId').equalTo(currentLandlordId).once('value');
        const landlordPropertyIds = {};
        landlordPropertiesSnapshot.forEach(child => {
            landlordPropertyIds[child.key] = true; // Store property IDs owned by this landlord
        });

        const filteredPayments = Object.entries(allPayments).filter(([paymentId, payment]) => {
            return landlordPropertyIds[payment.propertyId]; // Only include payments for this landlord's properties
        });

        if (filteredPayments.length > 0) {
            loadingPaymentsRow.classList.add('hidden');
            noPaymentsRow.classList.add('hidden');
            // Fetch associated user and property names for display
            const paymentDetailsPromises = filteredPayments.map(async ([paymentId, payment]) => {
                const userSnapshot = await database.ref('users/' + payment.userId).once('value');
                const userData = userSnapshot.val();
                const propertySnapshot = await database.ref('properties/' + payment.propertyId).once('value');
                const propertyData = propertySnapshot.val();

                return {
                    ...payment,
                    id: paymentId,
                    userName: userData ? userData.name : 'Unknown User',
                    propertyName: propertyData ? propertyData.title : 'Unknown Property'
                };
            });

            const detailedPayments = await Promise.all(paymentDetailsPromises);
            detailedPayments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate)); // Sort by date desc

            detailedPayments.forEach(payment => {
                const row = document.createElement('tr');
                row.className = 'border-b hover:bg-gray-50';
                row.innerHTML = `
                    <td class="py-3 px-4 text-gray-800">${payment.propertyName}</td>
                    <td class="py-3 px-4 text-gray-800">${payment.userName}</td>
                    <td class="py-3 px-4 text-green-600 font-semibold">N${new Intl.NumberFormat().format(payment.amount)}</td>
                    <td class="py-3 px-4 text-gray-800 capitalize">${payment.type.replace('_', ' ')}</td>
                    <td class="py-3 px-4 text-gray-600">${new Date(payment.paymentDate).toLocaleDateString()}</td>
                `;
                paymentsTableBody.appendChild(row);
            });
        } else {
            loadingPaymentsRow.classList.add('hidden');
            noPaymentsRow.classList.remove('hidden');
        }
    }, (error) => {
        console.error("Error fetching payments:", error);
        loadingPaymentsRow.classList.add('hidden');
        noPaymentsRow.classList.remove('hidden');
        noPaymentsRow.textContent = "Error loading payments.";
    });
}


// --- Profile Picture Upload ---
uploadLandlordProfileImageButton.addEventListener('click', () => {
    landlordProfileImageInput.click();
});

landlordProfileImageInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (file) {
        try {
            const base64Image = await convertFileToBase64(file);
            await database.ref('users/' + currentLandlordId).update({ profilePic: base64Image });
            landlordProfileImage.src = base64Image;
            headerProfilePic.src = base64Image; // Update header pic too
            showToast("Profile picture updated successfully!");
        } catch (error) {
            console.error("Error uploading profile picture:", error);
            showToast("Error uploading picture: " + error.message, "error");
        }
    }
});

// --- Edit Profile Logic ---
editProfileButton.addEventListener('click', () => {
    // Populate modal with current profile data
    modalName.value = profileName.textContent;
    modalEmail.value = profileEmail.textContent; // Email is readonly as per HTML
    modalPhoneNumber.value = profilePhoneNumber.textContent;
    showModal(editProfileModal);
});

closeEditProfileModalButton.addEventListener('click', () => {
    hideModal(editProfileModal);
});

saveProfileChangesButton.addEventListener('click', async () => {
    const newName = modalName.value;
    const newPhoneNumber = modalPhoneNumber.value;

    try {
        await database.ref('users/' + currentLandlordId).update({
            name: newName,
            phoneNumber: newPhoneNumber,
            // Email is not updated here as it's readonly and typically handled by Firebase Auth itself
        });
        showToast("Profile updated successfully!");
        hideModal(editProfileModal);
        // Re-display updated profile info
        const userRef = database.ref('users/' + currentLandlordId);
        userRef.once('value', (snapshot) => {
            const userData = snapshot.val();
            displayLandlordProfile(userData);
        });
    } catch (error) {
        console.error("Error updating profile:", error);
        showToast("Error updating profile: " + error.message, "error");
    }
});

// --- Logout ---
logoutButton.addEventListener('click', async () => {
    try {
        await auth.signOut();
        showToast("Logged out successfully!");
        window.location.href = 'login.html'; // Redirect to login page
    } catch (error) {
        console.error("Error logging out:", error);
        showToast("Error logging out: " + error.message, "error");
    }
});


// --- Modal Close Listeners ---
closeAddPropertyModalButton.addEventListener('click', () => {
    hideModal(addPropertyModal);
    addPropertyForm.reset();
    selectedFiles = [];
    imagePreviewsContainer.innerHTML = '';
    imageError.classList.add('hidden');
});

closeEditPropertyModalButton.addEventListener('click', () => {
    hideModal(editPropertyModal);
    editPropertyForm.reset();
    editSelectedFiles = [];
    editImagePreviewsContainer.innerHTML = '';
    editImageError.classList.add('hidden');
});

// --- Tab Navigation ---
tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetTab = button.dataset.tab;

        // Deactivate all buttons and hide all content
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.add('hidden'));

        // Activate clicked button and show target content
        button.classList.add('active');
        document.getElementById(targetTab + '-content').classList.remove('hidden');
    });
});

// Automatically open "Add Property" modal
addPropertyButton.addEventListener('click', () => {
    showModal(addPropertyModal);
});