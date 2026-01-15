/**
 * Dog CEO Explorer Logic
 * Handles API interactions, UI updates, and event listeners.
 */

// DOM Elements
const breedSelect = document.getElementById('breed-select');
const btnRandom = document.getElementById('btn-random');
const imageContainer = document.getElementById('image-container');
const dogImage = document.getElementById('dog-image');
const loadingSpinner = document.getElementById('loading');
const errorMessage = document.getElementById('error-message');
const breedNameDisplay = document.getElementById('breed-name');
const gallerySection = document.getElementById('gallery-section');
const galleryGrid = document.getElementById('gallery-grid');

// API Constants
const API_BASE = 'https://dog.ceo/api';

/**
 * Initialize application
 */
async function init() {
    await loadBreeds();
    // Load a random image on startup
    fetchRandomDog();
}

/**
 * Fetch and populate breed list
 */
async function loadBreeds() {
    try {
        const response = await fetch(`${API_BASE}/breeds/list/all`);
        const data = await response.json();

        if (data.status === 'success') {
            const breeds = Object.keys(data.message);

            breeds.forEach(breed => {
                const option = document.createElement('option');
                option.value = breed;
                option.textContent = capitalizeFirstLetter(breed);
                breedSelect.appendChild(option);
            });
        } else {
            showError('Impossible de charger la liste des races.');
        }
    } catch (error) {
        console.error('Error loading breeds:', error);
        showError('Erreur de connexion lors du chargement des races.');
    }
}

/**
 * Fetch a random dog image
 */
async function fetchRandomDog() {
    setLoading(true);
    resetUI();

    try {
        // If a breed is selected, use it, otherwise random
        const selectedBreed = breedSelect.value;
        let url = `${API_BASE}/breeds/image/random`;

        if (selectedBreed) {
            url = `${API_BASE}/breed/${selectedBreed}/images/random`;
            updateBreedTitle(selectedBreed);
            // Also fetch gallery for this breed
            fetchGallery(selectedBreed);
        } else {
            breedNameDisplay.classList.remove('visible');
            gallerySection.classList.remove('visible');
        }

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'success') {
            displayImage(data.message);
            // If random mode (no breed selected), try to extract breed from URL for display
            if (!selectedBreed) {
                const breedFromUrl = extractBreedFromUrl(data.message);
                updateBreedTitle(breedFromUrl);
                // In full random mode, we could opt to show a gallery of THAT breed, 
                // but let's keep it simple as per spec (gallery implied for breed selection)
            }
        } else {
            showError('Impossible de récupérer une image.');
        }
    } catch (error) {
        console.error('Error fetching image:', error);
        showError('Erreur de connexion.');
    } finally {
        // Allow image load event to clear loading state if successful, 
        // but if error, clear it here.
        if (dogImage.classList.contains('hidden')) {
            // setLoading(false); // Handled by onload or onerror
        }
    }
}

/**
 * Fetch a gallery of images for a specific breed
 * @param {string} breed 
 */
async function fetchGallery(breed) {
    try {
        const response = await fetch(`${API_BASE}/breed/${breed}/images/random/6`);
        const data = await response.json();

        if (data.status === 'success') {
            renderGallery(data.message);
        }
    } catch (error) {
        console.error('Error fetching gallery:', error);
    }
}

/**
 * Render gallery thumbnails
 * @param {string[]} images 
 */
function renderGallery(images) {
    galleryGrid.innerHTML = ''; // Clear previous

    images.forEach(imgUrl => {
        const div = document.createElement('div');
        div.className = 'gallery-item';

        const img = document.createElement('img');
        img.src = imgUrl;
        img.alt = 'Miniature chien';
        img.loading = 'lazy';

        div.onclick = () => {
            displayImage(imgUrl);
            // Scroll back up to main image slightly if needed, or just nicer UX
            imageContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };

        div.appendChild(img);
        galleryGrid.appendChild(div);
    });

    gallerySection.classList.remove('hidden');
    // Small delay to allow CSS transition to work if it was hidden
    setTimeout(() => {
        gallerySection.classList.add('visible');
    }, 50);
}

/**
 * Display the main image safely
 * @param {string} url 
 */
function displayImage(url) {
    // Hide previous image until new one loads (or keep showing it? usually nicer to clear or show loader overlay)
    // We already called setLoading(true) which shows the spinner.
    // Let's keep the spinner until the new image loads.

    dogImage.classList.add('hidden');
    dogImage.classList.remove('loaded');

    dogImage.onload = () => {
        setLoading(false);
        dogImage.classList.remove('hidden');
        // Small delay for fade in
        setTimeout(() => dogImage.classList.add('loaded'), 50);
    };

    dogImage.onerror = () => {
        setLoading(false);
        showError("L'image n'a pas pu être chargée.");
    };

    dogImage.src = url;
}

/**
 * Update UI Helper functions
 */
function setLoading(isLoading) {
    if (isLoading) {
        loadingSpinner.classList.remove('hidden');
        errorMessage.classList.add('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
    }
}

function resetUI() {
    errorMessage.classList.add('hidden');
}

function showError(msg) {
    loadingSpinner.classList.add('hidden');
    dogImage.classList.add('hidden');
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
}

function updateBreedTitle(breed) {
    if (!breed) return;
    breedNameDisplay.textContent = capitalizeFirstLetter(breed);
    breedNameDisplay.classList.remove('hidden');
    setTimeout(() => breedNameDisplay.classList.add('visible'), 50);
}

function capitalizeFirstLetter(string) {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1);
}

function extractBreedFromUrl(url) {
    // URL format: https://images.dog.ceo/breeds/breedname/image.jpg
    try {
        const parts = url.split('/');
        const breedIndex = parts.indexOf('breeds') + 1;
        if (breedIndex > 0 && breedIndex < parts.length) {
            let breed = parts[breedIndex];
            // Sometimes it's breed-subbreed
            return breed.replace('-', ' ');
        }
    } catch (e) {
        return 'Chien Aléatoire';
    }
    return 'Chien Aléatoire';
}

// Event Listeners
btnRandom.addEventListener('click', () => {
    // If a breed is selected, clear it to get a truly random dog? 
    // SPEC: "Au clic sur 'Chien aléatoire', appeler .../image/random" implies global random.
    // But usually simple UX preserves the filter if set.
    // The prompt says: "Au clic sur 'Chien aléatoire', appeler https://dog.ceo/api/breeds/image/random."
    // This explicitly requests the GLOBAL random endpoint. 
    // So I should probably clear the select or ignore it.
    // Let's clear the select for clarity.
    breedSelect.value = "";
    fetchRandomDog();
});

breedSelect.addEventListener('change', () => {
    if (breedSelect.value) {
        fetchRandomDog(); // This function handles the breed check
    }
});

// Start
init();
